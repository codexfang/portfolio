/** The top of jasonships.com/guides. */
export const page = {
  title: 'Internship, tech and career guides',
  text: 'Every link, deadline and detail from my videos, all in one place. The newest guide is up first, and I add another one with each new video.',
}

/** One guide. Add new ones to the top of the list: the first one is shown in full on /guides. */
export type Guide = {
  /** Its own page: "stripe" is jasonships.com/guides/stripe. */
  id: string
  title: string
  text: string
  /** The short answers people look for first. */
  facts: { label: string; value: string }[]
  sections: { title: string; points: string[] }[]
  link: { label: string; url: string }
  /** When the details were last checked, as shown on the page. */
  checked: string
  /** Set to true when it stops taking applications. The button goes away and the page says so. */
  closed?: boolean
  /** The video it goes with. A YouTube link plays on the page, the others are buttons. */
  video?: { youtube?: string; instagram?: string; tiktok?: string }
}

export const guides: Guide[] = [
  {
    id: 'stripe',
    title: 'Stripe high school internship',
    text: 'Stripe is hiring high school students as software engineering interns for summer 2027. You join a real team and own a project from start to finish.',
    facts: [
      { label: 'Pay', value: '$60 an hour' },
      { label: 'Where', value: 'San Francisco or Seattle, in person' },
      { label: 'When', value: '12 weeks in a row, between May and August 2027' },
      { label: 'Who', value: 'High school students graduating in 2027 or later' },
      { label: 'Deadline', value: 'Stripe doesn’t list one. Handshake says January 7, so apply before then.' },
    ],
    sections: [
      {
        title: 'What to send',
        points: [
          'A resume, or a short summary of your technical experience',
          'One or two examples of your strongest work, like a repo, a live product or a research paper',
          'For each one: the problem, what you did yourself, the hardest technical decision, how you tested it and what you learned',
          'Your transcript and test scores are optional',
        ],
      },
      {
        title: 'Before you apply',
        points: [
          'There’s no test score cutoff. They want to see what you’ve built.',
          'It’s small and very selective, so lead with your best project.',
          'You need to be there for all 12 weeks. It can’t be remote or shorter.',
          'You have to meet the minimum age and work requirements for the office by your start date.',
        ],
      },
    ],
    link: { label: 'Apply on Stripe', url: 'https://stripe.com/careers/listing/high-school-internship-software-engineering-summer-2027/8241260' },
    checked: 'December 31, 2026',
  },
]
