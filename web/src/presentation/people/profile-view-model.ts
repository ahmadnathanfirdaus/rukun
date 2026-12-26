import { Pager, UiState, ViewModel, mutableStateOf, type MutableState, type PagingSource, type State } from "compose-typescript";
import type { Me, Page, Photo, Post, Profile, Relationship, PhotoMonth } from "rukun-contract";
import type { PeopleRepository } from "../../domain/people/people.ts";
import type { EditProfileViewModel } from "./edit-profile-view-model.ts";
import { PeopleList } from "./people-list.ts";
import type { RelationshipStore } from "./relationship-store.ts";

export const PROFILE_TABS = ["posts", "about", "friends", "photos"] as const;
export type ProfileTab = (typeof PROFILE_TABS)[number];
export const toProfileTab = (value: string | null): ProfileTab => PROFILE_TABS.find((t) => t === value) ?? "posts";

/** A loaded profile with the lists that belong to it. */
export interface OpenProfile {
  profile: Profile;
  friends: PeopleList;
  photos: Pager<Photo>;
}

/** Where the albums of one person come from. */
export interface PhotoSource {
  months: (signal: AbortSignal) => Promise<PhotoMonth[]>;
  /** null for all of them. */
  photos: (month: string | null, cursor: string | null, signal: AbortSignal) => Promise<Page<Photo>>;
}

export type CreateProfileEditor = (profile: Profile, onSaved: (profile: Profile) => void) => EditProfileViewModel;

export interface ProfileDependencies {
  people: PeopleRepository;
  relationships: RelationshipStore;
  /** Downloads the form, which few visits need. */
  loadEditor: () => Promise<CreateProfileEditor>;
  /** Called after the own profile was edited, so the header follows. */
  onMeChanged: (change: Partial<Me>) => void;
}

export class ProfileViewModel extends ViewModel {
  private readonly page = mutableStateOf<UiState<OpenProfile | null>>(UiState.loading);
  private readonly openEditor = mutableStateOf<EditProfileViewModel | null>(null);
  private readonly openingEditor = mutableStateOf(false);
  private readonly refreshing = mutableStateOf(false);
  private readonly version = mutableStateOf(0);
  /** Came with a refresh, so the new feed does not have to ask again. */
  private newestPosts: Page<Post> | null = null;
  private wasShown = false;

  constructor(readonly username: string, private readonly deps: ProfileDependencies) {
    super();
    this.load();
  }

  /** The data is null when nobody has this username. */
  get state(): State<UiState<OpenProfile | null>> { return this.page; }
  /** The form of the edit dialog while it is open. */
  get editor(): State<EditProfileViewModel | null> { return this.openEditor; }
  get isOpeningEditor(): State<boolean> { return this.openingEditor; }
  get isRefreshing(): State<boolean> { return this.refreshing; }
  /** Goes up when the feed has to start over: it reads its source only once. */
  get postsVersion(): State<number> { return this.version; }

  readonly posts: PagingSource<Post> = async (cursor, signal) => {
    const newest = cursor === null ? this.newestPosts : null;
    this.newestPosts = null;
    return newest ?? this.deps.people.postsOf(this.username, { cursor, signal });
  };

  /** Its own object for as long as this page lives, so the albums stay as they were. */
  readonly photoSource: PhotoSource = {
    months: (signal) => this.deps.people.photoMonthsOf(this.username, signal),
    photos: (month, cursor, signal) => this.deps.people.photosOf(this.username, { month, cursor, signal }),
  };

  readonly load = (): void => {
    this.page.value = UiState.loading;
    this.viewModelScope.launch(async (signal) => {
      try {
        const profile = await this.deps.people.profile(this.username, signal);
        if (!signal.aborted) this.page.value = UiState.success(profile && this.open(profile));
      } catch (error) {
        if (!signal.aborted) this.page.value = UiState.error(error);
      }
    });
  };

  /** Loads everything again and changes the page once it is there. Resolves to false when that failed. */
  refresh = (tab: ProfileTab): Promise<boolean> => this.attempt(this.refreshing, async (signal) => {
    const { people } = this.deps;
    const [profile, posts] = await Promise.all([
      people.profile(this.username, signal), tab === "posts" ? people.postsOf(this.username, { cursor: null, signal }) : null,
    ]);
    if (signal.aborted) return;
    this.showProfile(profile);
    if (posts) {
      this.newestPosts = posts;
      this.version.value++;
    }
    const { value: page } = this.page;
    if (page.status === "success" && page.data) {
      page.data.friends.refresh();
      page.data.photos.refresh();
    }
  });

  /** Call it whenever the page opens. After the back button the old content is there at once, and only the profile itself is looked up again. */
  shown(): void {
    if (this.wasShown) {
      this.viewModelScope.launch(async (signal) => {
        try {
          const profile = await this.deps.people.profile(this.username, signal);
          if (!signal.aborted) this.showProfile(profile);
        } catch {
          // Nobody asked for this, and what is on the page is still fine.
        }
      });
    }
    this.wasShown = true;
  }

  relationshipWith(profile: Profile): Relationship {
    return this.deps.relationships.of(profile);
  }
  /** The loaded number, corrected for a friendship that started or ended on this screen. */
  friendCount(profile: Profile): number {
    return profile.friendCount + Number(this.relationshipWith(profile) === "friends") - Number(profile.relationship === "friends");
  }

  /** Resolves to false when the form could not be downloaded. */
  startEditing = (profile: Profile): Promise<boolean> => this.attempt(this.openingEditor, async (signal) => {
    const createEditor = await this.deps.loadEditor();
    if (signal.aborted) return;
    this.stopEditing();
    this.openEditor.value = createEditor(profile, (saved) => this.applySaved(saved));
  });
  stopEditing(): void {
    this.openEditor.value?.clear();
    this.openEditor.value = null;
  }

  protected override onCleared(): void {
    this.openEditor.value?.clear();
  }

  /** One at a time. Resolves to false when it failed. */
  private attempt(isRunning: MutableState<boolean>, work: (signal: AbortSignal) => Promise<void>): Promise<boolean> {
    if (isRunning.value) return Promise.resolve(true);
    isRunning.value = true;
    return new Promise((done) => this.viewModelScope.launch(async (signal) => {
      const succeeded = await work(signal).then(() => true, () => signal.aborted);
      isRunning.value = false;
      done(succeeded);
    }));
  }
  private applySaved(profile: Profile): void {
    this.showProfile(profile);
    this.deps.onMeChanged({ name: profile.name, avatarUrl: profile.avatarUrl, coverUrl: profile.coverUrl });
    this.stopEditing();
  }
  /** Keeps the lists that are there. */
  private showProfile(profile: Profile | null): void {
    const { value: page } = this.page;
    const before = page.status === "success" ? page.data : null;
    this.page.value = UiState.success(profile && (before ? { ...before, profile } : this.open(profile)));
  }

  private open(profile: Profile): OpenProfile {
    const { people } = this.deps;
    return {
      profile,
      friends: new PeopleList(this.viewModelScope, (query) => (cursor, signal) => people.friendsOf(this.username, { query, cursor, signal })),
      photos: new Pager({
        scope: this.viewModelScope, itemKey: (photo) => photo.id, source: (cursor, signal) => people.photosOf(this.username, { cursor, signal }),
      }),
    };
  }
}
