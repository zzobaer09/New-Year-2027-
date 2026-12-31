/**
 * Easily modifiable final New Year envelope message.
 * Edit the text inside the quotes below whenever you're ready —
 * no UI or component code needs to be touched.
 */
export const ENVELOPE_LETTER = {
  // Shown beneath the sealed envelope before opening
  envelopeLabel: 'A Special Note for You',
  envelopePrompt: 'Tap the wax seal to open',

  // Inside the opened keepsake letter (edit these freely!)
  title: 'Happy New Year, my love, Mowmita Naz 🐈,',
  paragraphs: [
    'So many things happened in my life last year, but you were the best part of all of it. We laughed together, cried together, enjoyed unforgettable moments, and stood by each other through the hard times. 2026 was the most meaningful year of my life. We visited so many places together—my favourites were kayaking at Diyabari (sorry, I forgot to add those pictures 😐), House of Ramen, and Beribadh. Which one was yours?',
    "It's a little sad to say goodbye to 2026 when it holds so many beautiful memories, but now we get to welcome 2027 and make it even more amazing together. I hope this year brings success and happiness to both of us.",
    'Lastly, you are the sweetest and most beautiful girl I have ever met, and I love you so much 💘. Wishing you a truly wonderful 2027. May Allah always bless us both.',
  ],
  signOff: 'Yours,',
  senderName: 'Fox 🦊',
  date: 'January 1, 2027',
};

/**
 * Optional Public / Private Split:
 * Set `enabled: true` if you share this same link with friends.
 * Answering correctly opens `ENVELOPE_LETTER` above; choosing "Skip as Guest"
 * displays the warm `PUBLIC_CARD` greeting below instead.
 */
export const SECRET_UNLOCK = {
  enabled: false,
  question: 'Where did we share our first cup of coffee?',
  hint: 'Hint: a quiet place with window seats',
  acceptedAnswers: ['coffee shop', 'cafe'], // case-insensitive
};

export const PUBLIC_CARD = {
  title: 'Happy New Year 2027',
  paragraphs: [
    'Wishing you a calm, luminous, and joyful start to the year ahead. May 2027 bring gentle mornings, unforgettable nights under bright skies, and the kind of memories worth keeping.',
  ],
  signOff: 'With warmth,',
  senderName: 'From our midnight sky to yours',
  date: 'January 1, 2027',
};
