/** Group chats. Letters are speakers; whoever joined the chat takes a letter for the length of one subject. */
export const GROUP_CHATS: readonly string[] = [
`A: Who's coming on {day}?
B: Me
C: Me, a bit late
D: I'll come straight from work
A: Who brings food?
B: I'll get {snack}
C: Drinks are on me
D: I'm bringing myself
A: Then bring some chairs too
D: Fine, two chairs`,
`A: (photo: meal) There's still so much left from yesterday
B: Why didn't I get any
C: Because you left early
B: Ever heard of a takeaway box
A: I'll bring you some tomorrow
D: Me too in that case
A: Get in line, all of you
C: This chat is only ever about food
B: That's why it exists`,
`A: Friendly reminder, this month's money for the group
B: Sent it this morning
C: Oh no I forgot
D: You forgot last month too
C: Sending it now!
A: Thank you, now we can pay for the field
B: Best treasurer
D: Seriously, everything's always so tidy`,
`A: Are we really leaving at five tomorrow?
B: Five in the MORNING?
A: Yes
C: I've set three alarms
D: I've only got one but it's my mother
B: That's the one that works
A: Meet at {place}
C: Okay
D: Nobody goes back to sleep after writing "on my way"
B: Why is everyone looking at me`,
`A: Any ideas what to give {friend}?
B: A book
C: There's still an unread one from last year
D: A plant?
B: The one from last year died
A: So what then
C: All the {snack} you can eat
D: That's a present for us
A: Perfect, we'll call it a birthday`,
`A: It's pouring, be careful if you're out
B: The road near {place} is flooded
C: Still at the office, waiting for it to stop
D: If your house is dry, maybe others can stop there
A: My door's open, I have noodles and coffee
C: On my way as soon as it slows down
B: Everyone write when you're home please
D: Home. Wet, but fine
A: Good`,
`A: I uploaded all the pictures from yesterday
B: Why are my eyes closed in every single one
C: At least you're consistent
D: Number seven is nice
A: That's the only one that isn't blurry
B: Who took these
A: I did
B: I mean, wow, great work`,
`A: Vote: Saturday or Sunday?
B: Saturday
C: Sunday
D: Saturday
A: Sunday for me
B: A tie
C: Invite one more person
D: Or rock paper scissors
A: Okay, rock paper scissors by voice message
B: How did this get so serious`,
`A: Has anyone seen a green umbrella?
B: The one with the wooden handle?
A: Yes
C: I took it home by accident, sorry
D: That umbrella has been to three houses now
A: Let it be, it likes to travel
C: I'll bring it back tomorrow
B: What if it rains tomorrow
C: Then the day after`,
`A: Has everyone read chapter four?
B: Yes, what an ending
C: No spoilers, I'm on chapter two
D: The uncle is suspicious
B: Right??
C: I SAID NO SPOILERS
A: We'll talk about it on {day}
D: Who's bringing snacks?
C: Whoever spoiled it`,
];
export const CHAT_NAMES = ["The Whole Family", "Independence Day Team", "Second Floor", "Futsal Tonight", "Melati Lane", "Mountain Plans", "Book Club", "Back Row", "Office Lunchboxes", "Trip Home", "Block Five", "Photo Team"] as const;
export const DEMO_CHAT_NAMES = ["Saturday Book Club", "Thursday Futsal", "High School Friends"] as const;
