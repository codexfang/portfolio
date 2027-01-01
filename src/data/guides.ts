/** The top of jasonships.com/guides. */
export const page = {
  title: 'Tech & Career Guides',
  text: 'The tools, prompts and step-by-step guides from my videos. Start here if you came from the comments.',
}

/** The first guide is shown in full on /guides. Each id also gets its own page. */
export type Guide = {
  id: string
  title: string
  text: string
  facts: { label: string; value: string; url?: string }[]
  sections: { title: string; points: string[]; prompt?: string }[]
  link: { label: string; url: string; download?: boolean }
  checked: string
  closed?: boolean
  video?: { youtube?: string; instagram?: string; tiktok?: string }
}

export const guides: Guide[] = [
  {
    id: 'ai-team',
    title: 'Build your own AI team',
    text: 'When I say “we,” I mean five tabs and one person who still has to fix the bugs. Here’s how to give each tab a job and build a tiny app together.',
    facts: [
      { label: 'Claude', value: 'Chief Technology Officer', url: 'https://claude.ai/' },
      { label: 'ChatGPT', value: 'Chief Strategy Officer', url: 'https://chatgpt.com/' },
      { label: 'Grok Bot', value: 'Head of Engineering', url: 'https://grok.com/' },
      { label: 'Gemini', value: 'Head of Research', url: 'https://gemini.google.com/' },
      { label: 'Perplexity', value: 'Head of Due Diligence', url: 'https://www.perplexity.ai/' },
    ],
    sections: [
      {
        title: '1. Set up your workspace',
        points: [
          'Open each linked tool in its own tab. Start a fresh chat for each role. If you only have one tool, use five separate chats in it and give the research chats links you’ve checked.',
          'Call your shared note “Team brief” and keep it open. These chats don’t share a workspace. You decide what makes it into the note and paste the latest version into the next chat.',
          'Use the example below for your first run. Keep passwords, API keys and private customer data out of the note.',
        ],
      },
      {
        title: '2. Write one brief',
        points: [
          'Try building a dinner bill splitter. The tricky part is the extra penny when three friends split $10.',
          'Copy the highlighted text into your note. For your own idea, replace the user, problem, constraints and test. Start each chat with the note, then send its prompt.',
        ],
        prompt: 'User: friends splitting dinner. Problem: rounded shares don’t always add up. Build a phone-friendly page that takes a final bill and a headcount. Show who pays each amount. One local HTML file, no accounts or payments. Test: $10 split three ways must give $3.34, $3.33 and $3.33.',
      },
      {
        title: '3. ChatGPT picks the scope',
        points: [
          'Start with the decision that saves the most work. What can you leave out? For dinner, I’d cut receipt scanning and let someone type in the total.',
          'Save one user story and three tests in the brief. Drop anything you won’t build today.',
        ],
        prompt: 'Act as my strategy lead. Turn this brief into one user story, the smallest feature that solves it and three pass/fail tests with exact inputs and outputs. Name two features to cut and explain why. Keep it under 120 words.',
      },
      {
        title: '4. Gemini checks the alternatives',
        points: [
          'Send Gemini the updated brief. Look for a reason someone might prefer your tool to the calculator already on their phone.',
          'Open the links yourself. Add one useful design choice to the brief, such as showing the number of people who owe each amount.',
        ],
        prompt: 'Research two ways people solve this problem today. Use a direct source for each or ask me for links if you can’t browse. Compare the steps a user takes. Separate observations from guesses. Suggest one thing to simplify and one question to ask a real user.',
      },
      {
        title: '5. Claude plans the build',
        points: [
          'Give Claude the brief and your chosen design. Ask for a plan short enough to hand to the next chat.',
          'Check the math yourself. For 1,000 cents and three people, give each person 333 cents, then add the remaining cent to one person’s share.',
        ],
        prompt: 'Act as my CTO. Write a build plan with inputs, validation, calculation, output and tests. Keep money in whole cents. Explain what happens with a remainder, a blank bill and a zero headcount. Flag any conflict with my brief. Finish with a checklist for the engineer.',
      },
      {
        title: '6. Grok Bot builds it',
        points: [
          'Paste the brief and Claude’s checklist into Grok. Ask for a single file so there’s nothing to install.',
          'Copy only the code into a plain text editor. Save it as split.html. Check that it has no external scripts or network calls, then open it in your browser.',
        ],
        prompt: 'Build the agreed page in one complete HTML file with inline CSS and JavaScript. Use labeled inputs, a Split button and clear errors. Make it work offline. Use no packages, tracking or remote requests. Return the file, then list the tests I should run. Don’t claim you ran them.',
      },
      {
        title: '7. Perplexity checks the work',
        points: [
          'Send the brief, the calculation function and your test results. Ask for a counterexample. A confident answer still needs a test.',
          'Try $0.05 divided by four. One person pays $0.02 and three pay $0.01. Change the headcount to zero and check that the old result disappears.',
        ],
        prompt: 'Audit this calculation against the brief. Find one input that could break it. Give the expected result, the actual result if I supplied it, and a way to reproduce the problem. Cite documentation for browser behavior. Label anything you can’t verify.',
      },
      {
        title: '8. Run the last test yourself',
        points: [
          'Try $12 for four people, $10 for three and a blank total. Expect $3 each, an extra penny for one person, then a clear error. Check that every valid split adds up.',
          'If a test fails, send the note below to Grok. Save the fix separately and rerun every test.',
          'Let a friend try it without instructions. Write down where they hesitate. That’s the first task for your next round.',
        ],
        prompt: 'Input: ___. Expected: ___. Actual: ___. Here is my current file. Explain the cause, make the smallest fix and return the complete corrected file. Add one test that would catch this bug next time.',
      },
      {
        title: '9. Give the team your own idea',
        points: [
          'Keep the five chats for this project. Start fresh ones for a different project so the dinner app doesn’t follow you around forever.',
          'Replace the example with the blank brief in the kit. For a different app, swap the money rules in Claude’s prompt for your trickiest constraint. For a non-coding project, ask Grok for a first draft instead of HTML.',
        ],
        prompt: 'End each reply with a handoff. What did we decide? What evidence supports it? What is still a guess? What does the next person need to do? Keep it under 80 words.',
      },
      {
        title: '10. Break a tie',
        points: [
          'If the tools disagree, go back to your test. If one says to round every share to $3.33, the three shares only total $9.99. There’s your answer.',
          'Save the decision in the brief. For the next change, go straight to the role you need. Five chats for a button color is a meeting that should’ve been an email.',
        ],
        prompt: 'Here are two proposed answers and the original brief. Identify the disagreement, give me the smallest test that distinguishes them and tell me what result would rule out each answer.',
      },
    ],
    link: { label: 'Get the starter kit', url: '/ai-team-starter-kit.txt', download: true },
    checked: 'January 1, 2027',
  },
]
