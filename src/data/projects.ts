export type Project = {
  slug: string
  title: string
  line: string
  text: string
  /** What the person can do with the demo. */
  demo: string
  highlights: { title: string; text: string }[]
  links: { label: string; url: string }[]
  tools: string[]
}

export const projects: Project[] = [
  {
    slug: 'alterect',
    title: 'Alterect',
    line: 'Git for construction drawings',
    text: 'An automated change-detection platform that ends manual blueprint comparison. Engineers upload a PDF and instantly see every wall, pipe and outlet that moved between revisions.',
    demo: 'Drag any wall, pipe, duct or outlet. The same detection steps and risk formula as Alterect, running in your browser.',
    highlights: [
      { title: 'Computer vision diff', text: 'An OpenCV engine compares binary ink masks with morphological dilation, finding added, removed and modified content across multipage PDFs with zero false positives from anti-aliasing.' },
      { title: 'Risk scoring', text: 'Five factors (change extent, volume, trade impact, composition and concentration) become a 0 to 100 score with a breakdown and a recommendation.' },
      { title: 'Alerts for the right trade', text: 'Discipline detection sorts each change by trade and routes it to that team in Slack, with severity.' },
      { title: 'Dropbox and Slack pipeline', text: 'OAuth and webhooks ingest new drawings automatically. Tokens are written to both SQLite and Supabase, so nothing is lost when a server restarts.' },
      { title: 'Serverless proxy', text: 'A FastAPI backend acts as a thin layer over the Supabase REST API for auth, storage and the database.' },
      { title: 'Full-stack deployment', text: 'React 18, Vite and Tailwind on GitHub Pages, FastAPI on Render, and Supabase PostgreSQL.' },
    ],
    links: [
      { label: 'Visit Alterect', url: 'https://www.alterect.com/' },
      { label: 'Source code', url: 'https://github.com/codexfang/alterect' },
    ],
    tools: ['Python', 'OpenCV', 'FastAPI', 'Supabase', 'PostgreSQL', 'React', 'TypeScript'],
  },
  {
    slug: 'stratus',
    title: 'Stratus',
    line: 'Autonomous robotic ITAD system',
    text: 'Sorting triage that gives a 6-DOF robotic arm eyes and a brain. Stratus recognizes decommissioned hardware by sight, then picks, grades and places it into bins for IT asset disposition.',
    demo: 'Drop hardware on the bench, or grab a piece and throw it. The arm finds it and sorts it.',
    highlights: [
      { title: 'Object detection', text: 'YOLO-World recognizes 27 e-waste categories, including laptops, phones, batteries and cables, at any angle.' },
      { title: 'Torque gripping', text: 'A Damiao 4310 brushless motor in spring mode closes to a set torque instead of crushing objects at full travel.' },
      { title: 'Visual servoing', text: 'It segments the gripper from a workspace frame, measures the pixel offset to the target and corrects its approach, with no calibration needed.' },
      { title: 'Multistage picking', text: 'Pre-approach, servoing, open-jaw descent, forward insertion, torque-bounded grip, lift, bin drop and return home.' },
      { title: 'Actuator control', text: 'Across mixed DM-J4340P and DM-J4310 motors, the control loop stops and restores around each slew, which eliminates CAN frame corruption.' },
      { title: 'Swappable by design', text: 'Abstract arm, classifier and telemetry protocols let any camera, model or MQTT backend slot in.' },
      { title: 'Cloud telemetry', text: 'AWS IoT Core streams telemetry, Rekognition is the backup vision model, and DynamoDB keeps the logs.' },
    ],
    links: [{ label: 'Source code', url: 'https://github.com/codexfang/stratus' }],
    tools: ['Python', 'YOLO-World', 'OpenCV', 'AWS IoT Core', 'AWS Rekognition', 'DynamoDB'],
  },
]
