// The home page's list. id is also the folder name: never rename or reuse one, or saved reactions go to the wrong app.
// Only names listed in READY are shown.
const READY = ['fill', 'finish', 'five', 'look-up', 'write', 'tell', 'ask', 'counter', 'tai', 'one-more', 'first-read', 'check', 'room'];
const APPS = [
  ['fill', 'One fill', 'Loop a drum fill slowly. Opens at the speed you left.', 'own', '#f0532d'],
  ['finish', 'One finish line', 'One thing, for one person, and the next bit written down.', 'own', '#ffb3c7'],
  ['one-more', 'One more', 'A run made of short bits. Stop after any of them.', 'own', '#7fd1ae'],
  ['five', 'Five questions', 'Think something through, and actually reach the end.', 'own', '#b9a5f5'],
  ['first-read', 'First read', 'Tonight, choose the first thing you read tomorrow.', 'own', '#f9c846'],
  ['look-up', 'Look up', 'One thing to notice, then the screen goes blank.', 'own', '#8fd0f5'],
  ['write', 'Write the word', 'Write a Chinese word from memory and check at once.', 'own', '#ff8f6b'],
  ['tell', 'Tell it once', 'Get asked, and a short story writes itself down.', 'own', '#f4e3c1'],
  ['ask', 'Ask one thing', 'One plain question to carry into a catch-up.', 'others', '#ff9ecb'],
  ['shortlist', 'Shortlist', 'A group says yes, maybe or no. See what’s left.', 'others', '#5bc0be'],
  ['who', 'Who can play', 'See which section is short while there’s still time.', 'others', '#c9b6ff'],
  ['check', 'Quick check', 'Guess who’s lost, then ask three questions.', 'others', '#a8dadc'],
  ['counter', 'At the counter', 'Rehearse the airport, one question at a time.', 'others', '#9ad1ff'],
  ['tai', 'Count the tai', 'Tap in a mahjong hand and see how it adds up.', 'others', '#58b27c'],
  ['use-it-up', 'Use it up', 'Tick what’s in the fridge. Get a dinner and a short list.', 'home', '#ffd23f'],
  ['room', 'Move the room', 'Shift the furniture before you lift anything.', 'home', '#e6b89c'],
  ['places', 'Where it lives', 'Lost something? Look in the likeliest place first.', 'home', '#b5d99c'],
  ['tap', 'Fix the tap', 'Find out what’s wrong, then one step at a time.', 'home', '#7cc6d6']
].map(([id, name, line, group, bg]) => ({ id, name, line, group, bg })).filter(a => READY.includes(a.id));
