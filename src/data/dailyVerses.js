// Public domain scripture verses for daily encouragement and mental health comfort
export const DAILY_VERSES = [
  {
    reference: 'Psalm 34:18',
    text: 'The Lord is near to those who have a broken heart, and saves those who have a crushed spirit.',
    theme: 'Comfort in Sorrow',
  },
  {
    reference: 'Psalm 94:19',
    text: 'In the multitude of my thoughts within me, your comforts delight my soul.',
    theme: 'Calm in Anxiety',
  },
  {
    reference: '1 Kings 19:5',
    text: 'All at once an angel touched him, and said to him, "Arise and eat."',
    theme: 'Gentle Care in Weariness',
  },
  {
    reference: 'Matthew 11:28',
    text: 'Come to me, all you who labor and are heavily burdened, and I will give you rest.',
    theme: 'Rest for the Weary',
  },
  {
    reference: 'Isaiah 41:10',
    text: 'Do not be afraid, for I am with you. Do not be dismayed, for I am your God. I will strengthen you; yes, I will help you.',
    theme: 'Strength & Presence',
  },
  {
    reference: 'Philippians 4:6-7',
    text: 'In everything by prayer and petition with thanksgiving, let your requests be made known to God. And the peace of God will guard your hearts and thoughts.',
    theme: 'God’s Peace',
  },
  {
    reference: '2 Corinthians 12:9',
    text: 'He has said to me, "My grace is sufficient for you, for my power is made perfect in weakness."',
    theme: 'Grace in Weakness',
  },
  {
    reference: 'Psalm 23:1-3',
    text: 'The Lord is my shepherd; I shall lack nothing. He makes me lie down in green pastures. He restores my soul.',
    theme: 'Restoration',
  },
  {
    reference: 'Psalm 46:1-2',
    text: 'God is our refuge and strength, a very present help in trouble. Therefore we will not fear.',
    theme: 'Safe Refuge',
  },
  {
    reference: 'Lamentations 3:22-23',
    text: 'It is because of the Lord’s loving kindnesses that we are not consumed, because his compassions don’t fail. They are new every morning.',
    theme: 'Mercy Each Morning',
  },
  {
    reference: '1 Peter 5:7',
    text: 'Casting all your worries on him, because he cares for you.',
    theme: 'Release Worry',
  },
  {
    reference: 'Psalm 147:3',
    text: 'He heals the broken in heart, and binds up their wounds.',
    theme: 'Healing Broken Hearts',
  },
  {
    reference: 'Romans 8:38-39',
    text: 'Neither death, nor life, nor things present, nor things to come shall be able to separate us from the love of God.',
    theme: 'Unshakable Love',
  },
  {
    reference: 'John 14:27',
    text: 'Peace I leave with you. My peace I give to you; not as the world gives, give I to you. Do not let your heart be troubled.',
    theme: 'Gift of Peace',
  },
  {
    reference: 'Psalm 121:1-2',
    text: 'I will lift up my eyes to the hills. Where does my help come from? My help comes from the Lord, who made heaven and earth.',
    theme: 'Unfailing Help',
  },
  {
    reference: 'Jeremiah 29:11',
    text: 'For I know the plans that I have for you, says the Lord, plans for peace, and not for harm, to give you hope in your latter end.',
    theme: 'Future & Hope',
  },
  {
    reference: 'Psalm 61:2',
    text: 'From the end of the earth I will call to you, when my heart is overwhelmed. Lead me to the rock that is higher than I.',
    theme: 'When Overwhelmed',
  },
  {
    reference: '2 Timothy 1:7',
    text: 'For God didn’t give us a spirit of fear, but of power, love, and self-control.',
    theme: 'Sound Mind',
  },
  {
    reference: 'Zephaniah 3:17',
    text: 'The Lord your God is among you, a mighty one who will save. He will rejoice over you with joy. He will calm you in his love.',
    theme: 'Calmed in Love',
  },
  {
    reference: 'Psalm 42:11',
    text: 'Why are you in despair, my soul? Why are you disturbed within me? Hope in God! For I shall still praise him, the health of my countenance, and my God.',
    theme: 'Hope in the Fog',
  },
  {
    reference: 'Romans 15:13',
    text: 'Now may the God of hope fill you with all joy and peace in believing, that you may abound in hope.',
    theme: 'Abounding Hope',
  },
  {
    reference: 'Hebrews 4:16',
    text: 'Let us therefore draw near with boldness to the throne of grace, that we may receive mercy, and may find grace to help in time of need.',
    theme: 'Boldness in Grace',
  },
  {
    reference: 'Psalm 73:26',
    text: 'My flesh and my heart fails, but God is the strength of my heart and my portion forever.',
    theme: 'Strength When Heart Fails',
  },
  {
    reference: 'Isaiah 40:29',
    text: 'He gives power to the weak. He increases the strength of him who has no might.',
    theme: 'Strength for the Faint',
  },
  {
    reference: '2 Thessalonians 3:16',
    text: 'Now may the Lord of peace himself give you peace at all times in every way. The Lord be with you all.',
    theme: 'Peace at All Times',
  },
  {
    reference: 'Psalm 30:5',
    text: 'Weeping may stay for the night, but joy comes in the morning.',
    theme: 'Morning Joy',
  },
  {
    reference: 'Exodus 14:14',
    text: 'The Lord will fight for you, and you shall hold your peace.',
    theme: 'Held in Stillness',
  },
  {
    reference: 'Psalm 119:50',
    text: 'This is my comfort in my affliction, for your word has given me life.',
    theme: 'Living Comfort',
  },
  {
    reference: 'Matthew 6:34',
    text: 'Therefore do not be anxious for tomorrow, for tomorrow will be anxious for itself. Each day has enough trouble of its own.',
    theme: 'One Day at a Time',
  },
  {
    reference: 'Proverbs 3:5-6',
    text: 'Trust in the Lord with all your heart, and do not lean on your own understanding. In all your ways acknowledge him, and he will make your paths straight.',
    theme: 'Trust in Transition',
  },
  {
    reference: 'Joshua 1:9',
    text: 'Be strong and courageous. Do not be afraid, neither be dismayed, for the Lord your God is with you wherever you go.',
    theme: 'Courage on the Journey',
  },
];

/**
 * Returns today's verse based on day of year, or an optional override
 */
export function getDailyVerse(customDate = new Date()) {
  const startOfYear = new Date(customDate.getFullYear(), 0, 1);
  const diffDays = Math.floor((customDate - startOfYear) / (1000 * 60 * 60 * 24));
  const index = Math.abs(diffDays) % DAILY_VERSES.length;
  return DAILY_VERSES[index];
}
