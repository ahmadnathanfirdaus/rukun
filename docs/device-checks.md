# Checks on real devices

Tests and a desktop browser cannot show these. Tick a line once it was seen working, with the date and browser. The checks for single components are in the repository of the framework.

- [ ] A 12 MB phone photo at each quality, compared with the size shown before sending; also HEIC from an iPhone
- [ ] A large video over mobile data: pause, go offline and back, cancel
- [ ] Feed videos on an iPhone and Android: muted start, sound with a tap
- [ ] A video story with sound on an iPhone, press and hold, and the tap areas
- [ ] Voice messages by holding and by clicking, also with the first permission question; a recording from Chrome plays in Safari and the other way round
- [ ] The next voice message starts by itself, or waits for a tap
- [ ] The text field of a chat stays above the keyboard, on the page and in the dock
- [ ] Profile picture with the camera: allow, refuse, switch cameras, and the light goes off
- [ ] Friend codes: one phone reads the code from the screen of the other; the light goes off after closing, and a code of another site is refused
- [ ] Photos of a post: swiping between them does not start the back gesture or get in the way of scrolling
- [ ] The menu of a post from below: pull it down to close
- [ ] The calendar file of an event opens in the calendar of iPhone and Android
- [ ] Press and hold on a message or a photo opens its menu, and selecting text still works
- [ ] "Use my location" when selling: allow, refuse, refuse for good
- [ ] The share sheet for events and listings
- [ ] The back button in the profile form asks before changes are lost

## Only a person can judge

- [ ] The reaction picker and swipe rows with VoiceOver and TalkBack
- [ ] Whether announcements come at a good moment and are not too many: chat, stories, and loading

## Checked without a device

These ran in the engines that Playwright brings, with a fake microphone. A real phone can still differ.

- Two people at once, one of them in WebKit: a voice message recorded in one plays in the other
- One person makes an offer, reports a post, and sends a request with a code; the other one answers, in Chromium and in WebKit
- Every page at 360px in dark mode in WebKit, without anything wider than the screen
