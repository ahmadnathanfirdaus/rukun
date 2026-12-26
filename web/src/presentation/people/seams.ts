import { people } from "../../di/people.ts";
import { PeopleToKnow as Suggestions } from "./people-to-know.ts";

/** What other parts of Rukun show of people. */
export const PeopleToKnow = () => Suggestions(people);
