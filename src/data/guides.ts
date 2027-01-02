/** The top of jasonships.com/guides. */
export const page = {
  title: 'Tech & Career Guides',
  text: 'The tools, prompts and step-by-step guides from my videos. Start here if you came from the comments.',
}

/** One guide. Add new ones to the top of the list. /guides lists them all, and each id is its own page: "internships" is /guides/internships. */
export type Guide = {
  id: string
  title: string
  text: string
  /** Its row in the table on /guides. Add videoUrl once the video is posted and the name becomes a link. */
  row: { has: string; video: string; videoUrl?: string; word: string }
  facts: { label: string; value: string; url?: string }[]
  sections: { title: string; points: string[]; prompt?: string; tool?: string; link?: { label: string; url: string } }[]
  /** The big button at the top. Leave it out when each section has its own link. */
  link?: { label: string; url: string; download?: boolean }
  checked: string
  closed?: boolean
  video?: { youtube?: string; instagram?: string; tiktok?: string }
}

export const guides: Guide[] = [
  {
    id: 'internships',
    title: '10 summer 2027 internships still open',
    row: { has: '10 paid roles with pay, who can apply and links', video: 'Summer 2027 internships', word: 'INTERN' },
    text: 'Ten paid software internships, starting with the three from my video. I checked every one on the company’s own site. They could close any day, so start with the one that fits you best.',
    facts: [
      { label: 'Rocket Lab', value: '$30 an hour in Long Beach, CA', url: 'https://job-boards.greenhouse.io/rocketlab/jobs/8232634003' },
      { label: 'Skydio', value: '$47 an hour in San Mateo, CA', url: 'https://jobs.ashbyhq.com/skydio/79fdda46-4ff5-42c7-b208-55f2084cdb8c' },
      { label: 'Waymo', value: '$60 an hour in Mountain View, CA', url: 'https://careers.withwaymo.com/jobs/2027-summer-intern-bs-ms-phd-software-engineer-eval-data-infra-mountain-view-california-united-states' },
      { label: 'Ramp', value: '$12,500 a month plus housing money in New York, NY', url: 'https://jobs.ashbyhq.com/ramp/acf6b28d-767f-483f-8ff2-114620cd7e04' },
      { label: 'Figure', value: '$40 to $45 an hour in San Jose, CA', url: 'https://job-boards.greenhouse.io/figureai/jobs/4736969006' },
      { label: 'Lucid Motors', value: '$53 to $72 an hour in Newark, CA', url: 'https://lucidmotors.com/careers/search/5290904007' },
      { label: 'Notion', value: '$57 an hour listed for bachelor’s students, in San Francisco, CA', url: 'https://jobs.ashbyhq.com/notion/43ffba97-b64a-4c6a-ac13-c803253c9413' },
      { label: 'Figma', value: '$55 an hour plus housing money in San Francisco or New York', url: 'https://job-boards.greenhouse.io/figma/jobs/6143238004' },
      { label: 'DoorDash', value: '$110,600 to $162,700 a year, paid for the 12 weeks you’re there', url: 'https://job-boards.greenhouse.io/doordashusa/jobs/8171041' },
      { label: 'Muon Space', value: '$40 an hour in San Jose, CA', url: 'https://job-boards.greenhouse.io/muonspace/jobs/5293973007' },
    ],
    sections: [
      {
        title: 'Rocket Lab: Flight Software Intern',
        points: [
          'Help design and test flight software at a company that builds rockets and spacecraft.',
          'You need a 3.0 GPA, 3 months of hands-on experience (projects count) and at least one semester of school left after the internship.',
          'You have to be a U.S. citizen, a green card holder, a refugee or an asylee, or be able to get approved by the U.S. government.',
        ],
        link: { label: 'Apply at Rocket Lab', url: 'https://job-boards.greenhouse.io/rocketlab/jobs/8232634003' },
      },
      {
        title: 'Skydio: Software Engineer Intern',
        points: [
          'Build the web app and backend that run fleets of self-flying drones.',
          'They’re looking for juniors, seniors and master’s students who’ve built real web apps.',
          'Know Python, Go or TypeScript, plus a framework like React.',
        ],
        link: { label: 'Apply at Skydio', url: 'https://jobs.ashbyhq.com/skydio/79fdda46-4ff5-42c7-b208-55f2084cdb8c' },
      },
      {
        title: 'Waymo: Software Engineer Intern, Eval Data Infra',
        points: [
          'Build the data tools that test the software driving the car.',
          'Open to bachelor’s, master’s and PhD students in computer science or something close to it.',
          'You need strong C++ or Python, and experience with systems that handle a lot of data.',
        ],
        link: { label: 'Apply at Waymo', url: 'https://careers.withwaymo.com/jobs/2027-summer-intern-bs-ms-phd-software-engineer-eval-data-infra-mountain-view-california-united-states' },
      },
      {
        title: 'Ramp: Software Engineering Intern, Backend',
        points: [
          'Work on payments, fraud, data and AI for a company that handles business spending.',
          'You have to graduate in December 2027 or later.',
          'They want to see things you’ve built and shipped. You don’t need to know their tools already.',
        ],
        link: { label: 'Apply at Ramp', url: 'https://jobs.ashbyhq.com/ramp/acf6b28d-767f-483f-8ff2-114620cd7e04' },
      },
      {
        title: 'Figure: Embedded Software Engineering Intern',
        points: [
          'Build the system that sends software updates to humanoid robots.',
          'It’s for rising seniors and recent grads. You have to be graduating within a year.',
          'Know C, C++, Rust or Python, plus the basics of Linux and networking.',
        ],
        link: { label: 'Apply at Figure', url: 'https://job-boards.greenhouse.io/figureai/jobs/4736969006' },
      },
      {
        title: 'Lucid Motors: Intern, Embedded Software',
        points: [
          'Write and debug the code that runs on the computers inside electric cars.',
          'Open to bachelor’s and master’s students. Your pay depends on your degree level.',
          'You need strong C or C++ and some experience with microcontrollers.',
        ],
        link: { label: 'Apply at Lucid Motors', url: 'https://lucidmotors.com/careers/search/5290904007' },
      },
      {
        title: 'Notion: Software Engineering Intern, Full Stack',
        points: [
          'Ship features that help new people find Notion and get started.',
          'You have to graduate before summer 2028 and have done an internship before.',
          'Know React and TypeScript. They ask you to apply to only one of their intern roles.',
        ],
        link: { label: 'Apply at Notion', url: 'https://jobs.ashbyhq.com/notion/43ffba97-b64a-4c6a-ac13-c803253c9413' },
      },
      {
        title: 'Figma: Software Engineer Intern',
        points: [
          'Pick what you’re into when you apply: product, backend or security.',
          'They don’t list a graduation year. Class, work and personal projects all count as experience.',
          'You’ll answer why you want to work there, so don’t leave that part for last.',
        ],
        link: { label: 'Apply at Figma', url: 'https://job-boards.greenhouse.io/figma/jobs/6143238004' },
      },
      {
        title: 'DoorDash: Software Engineer, Intern',
        points: [
          'You can pick from New York, San Francisco, Sunnyvale, Los Angeles and Seattle.',
          'You have to graduate between fall 2027 and summer 2028.',
          'Know one language like Python or Java well, and have some experience with databases.',
        ],
        link: { label: 'Apply at DoorDash', url: 'https://job-boards.greenhouse.io/doordashusa/jobs/8171041' },
      },
      {
        title: 'Muon Space: Software Engineering Intern, Information Systems',
        points: [
          'Build the internal tools that keep a satellite company running.',
          'You have to be a U.S. citizen.',
          'Know JavaScript, TypeScript or Python. React and Node.js help.',
        ],
        link: { label: 'Apply at Muon Space', url: 'https://job-boards.greenhouse.io/muonspace/jobs/5293973007' },
      },
      {
        title: 'Before you apply',
        points: [
          'Put the project that fits the job best at the top of your resume. For Skydio or Notion, that’s a web app. For Rocket Lab or Figure, it’s something in C, C++, Rust or Python.',
          'Say what you built, what was hard about it and how you know it works.',
          'If one has closed, look through that company’s other intern roles before you give up on it.',
        ],
      },
    ],
    checked: 'January 2, 2027',
  },
  {
    id: 'ai-team',
    title: 'Build your own AI team',
    row: { has: 'Prompts to copy and a starter kit to download', video: 'My Entire Team Fits in 5 Browser Tabs', videoUrl: 'https://www.youtube.com/shorts/J5irLkugL4I', word: 'GUIDE' },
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
        title: '1. Start with your own idea',
        points: [
          'Tap Copy prompt, open ChatGPT and paste. It’ll interview you, then write five prompts for your idea. No idea yet? Try the dinner app in step 2.',
          'Open a separate chat for each role. One tool with five chats works too. Keep the decisions in a note called Team brief and share it yourself. Leave out passwords, keys and private customer data.',
        ],
        tool: 'ChatGPT',
        prompt: 'Act as my cofounder. First ask me what I want to build, who it helps and what I can finish this week. Wait for my reply. Then give me a short project brief and five separate prompts I can paste into fresh chats. Assign strategy to ChatGPT, research to Gemini, technical planning to Claude, implementation to Grok and verification to Perplexity. Put my idea, constraints and a concrete success test inside every prompt. Tell me what to pass from one chat to the next. Flag assumptions and leave the final decisions to me.',
      },
      {
        title: '2. Try the dinner app',
        points: [
          'Split $10 three ways on a calculator. If everyone pays $3.33, someone still owes a penny. That’s the whole product idea.',
          'Use this prompt for a quick project brief. The five role prompts below each include the example, so you can also jump straight to one. Add your notes after a prompt if you changed the plan.',
        ],
        tool: 'ChatGPT',
        prompt: 'Write a five-line brief for a mobile web app that splits a dinner bill equally among friends. It must work offline in one HTML file. A $10 bill for three people should give one share of $3.34 and two of $3.33. Give me the user, problem, smallest solution, one thing to leave out and the test that proves it works.',
      },
      {
        title: '3. ChatGPT picks the scope',
        points: [
          'What can you leave out? I’d skip receipt scanning and let someone type in the total.',
          'Save the user story and tests in your note. Give Gemini the one decision you’re least sure about.',
        ],
        tool: 'ChatGPT',
        prompt: 'You’re my Chief Strategy Officer. I have one evening to build a phone-friendly dinner bill splitter. Friends enter the final bill and headcount. Every cent must be accounted for. Give me one user story, the smallest useful feature set, two features to cut and three tests with exact inputs and expected results. End with one question for my researcher. Keep it under 150 words.',
      },
      {
        title: '4. Gemini checks the alternatives',
        points: [
          'Open the sources yourself. Look for one thing your app can do better than the calculator on your phone.',
          'Give Claude one design decision, such as showing how many people owe each amount.',
        ],
        tool: 'Gemini',
        prompt: 'You’re my Head of Research. Compare a phone calculator and one existing bill-splitting tool for three friends dividing $10 evenly. Show each step, what happens to the extra cent and where a person might get stuck. Link to a direct source for each tool. If you can’t check a source, say so and ask for a link. Separate observations from guesses. Recommend one design choice for a tiny offline app and one question to ask a real user.',
      },
      {
        title: '5. Claude plans the build',
        points: [
          'Check the math. Three shares of 333 cents leave one cent. Add it to the first share.',
          'Paste the engineering checklist under the Grok prompt if you want Grok to follow Claude’s plan.',
        ],
        tool: 'Claude',
        prompt: 'You’re my CTO. Plan a one-file offline HTML app that splits a final dinner bill by headcount. Explain how to parse dollars into integer cents, divide them and distribute leftover cents fairly. Show the result for $10 divided by 3 and $0.05 divided by 4. Handle a blank bill, negative values, too many decimal places and a zero or fractional headcount. Finish with a short checklist I can give an engineer. No code yet.',
      },
      {
        title: '6. Grok Bot builds it',
        points: [
          'Copy only the code into a plain text editor and save it as split.html. Check for external scripts or network calls before opening it in a browser.',
          'Try it on a phone. Keep the code and your test results for Perplexity.',
        ],
        tool: 'Grok Bot',
        prompt: 'You’re my Head of Engineering. Build a mobile dinner bill splitter in one offline HTML file with inline CSS and JavaScript. Use a labeled bill input, a positive whole-number headcount and a Split button. Parse the bill as integer cents. Give one extra cent to each of the first people until the remainder is gone. Group equal shares and show the total. Reject invalid inputs and clear stale results. Use no packages or network calls. Return one complete code block and three manual tests, including $10 split three ways.',
      },
      {
        title: '7. Perplexity checks the work',
        points: [
          'Run this alone to get a test plan. Add the calculation function and your results for a code review.',
          'Try $0.05 divided by four. One person pays $0.02 and three pay $0.01. Change the headcount to zero and check that the old result disappears.',
        ],
        tool: 'Perplexity',
        prompt: 'You’re my Head of Due Diligence. Test the design of an offline dinner bill splitter that distributes leftover cents one at a time. Give me a table of inputs, expected results and failure signs. Include $10 for 3, $0.05 for 4, a blank bill, invalid decimals and a valid split followed by zero people. Confirm that valid shares sum to the bill and differ by at most one cent. If I include code, review it against those tests. Otherwise give me the test plan only. Never invent actual results.',
      },
      {
        title: '8. Fix a failed test',
        points: [
          'If a check fails, paste this into the Grok chat. Save the corrected file separately and rerun the tests.',
          'Let a friend try the app without instructions. Watch where they hesitate.',
        ],
        tool: 'Grok Bot',
        prompt: 'Help me debug my dinner bill splitter. Ask for the failing input, expected result, actual result and the relevant code, then wait. Once I reply, explain the cause, make the smallest fix and show the corrected code. Include one test that would catch the bug again. Tell me what still needs to be tested manually.',
      },
      {
        title: '9. Pass work between chats',
        points: [
          'Use this at the end of any working chat. Review the summary before pasting it into the next one.',
          'Keep only the decisions you actually approved. If you change projects, start fresh chats.',
        ],
        prompt: 'Write a handoff I can paste into a fresh chat. Include the goal, user, constraints, decisions I approved, evidence, open questions and one next task with a pass/fail test. Mark guesses clearly. If the project details are missing, ask me for them first. Keep it under 120 words.',
      },
      {
        title: '10. Break a tie',
        points: [
          'When two answers disagree, go back to your test. Three shares of $3.33 only total $9.99. There’s your answer.',
          'For the next change, go straight to the role you need. Five chats for a button color is a meeting that should’ve been an email.',
        ],
        prompt: 'Help me choose between two competing answers. Ask me for my goal, both answers and the constraint that matters most, then wait. After I reply, isolate the disagreement and propose the smallest test that could settle it. Explain which result would rule out each answer. If neither passes, tell me why.',
      },
    ],
    link: { label: 'Get the starter kit', url: '/ai-team-starter-kit.txt', download: true },
    checked: 'January 1, 2027',
  },
]
