/** Legal and about texts, shown in the app and on the website. Keep docs/privacy.md in step. */

export const APP_NAME = 'Stepwise Lab';
export const REPO_URL = 'https://github.com/manishekhawat/OpenLearningAlgos';
export const ISSUES_URL = `${REPO_URL}/issues`;
export const PRIVACY_UPDATED = '28 November 2026';

export const privacy: { h: string; p: string[] }[] = [
  {
    h: 'In short',
    p: [
      'Stepwise Lab has no accounts, no ads and no tracking. Your progress stays on your phone.',
      'The only network traffic is downloading lesson updates from GitHub.',
    ],
  },
  {
    h: 'What is stored on your device',
    p: [
      'Lessons you finished, your best quiz scores, the last lesson you opened and your settings. They are stored only on your phone and are deleted when you uninstall the app or use Settings, Reset progress.',
      'A copy of downloaded lessons is cached so the app works offline.',
    ],
  },
  {
    h: 'Network',
    p: [
      'At launch, and when you tap “Check for new lessons”, the app downloads lesson files from GitHub (raw.githubusercontent.com). Like any web server, GitHub receives your IP address and basic device information with each request; see the GitHub Privacy Statement. The app sends nothing else.',
    ],
  },
  {
    h: 'Camera',
    p: [
      'The camera is used only for the optional “view on your desk” screen, which draws a 3D model over the live picture. Images are processed on the phone, never recorded, saved or sent anywhere. You can refuse or withdraw camera permission at any time.',
    ],
  },
  {
    h: 'Crash reports',
    p: ['If something goes wrong, the app can show an error report that you may choose to copy and send to us. Nothing is sent automatically.'],
  },
  {
    h: 'Children',
    p: ['Stepwise Lab is intended for learners aged 13 and over. It collects no personal information from anyone.'],
  },
  {
    h: 'Changes and contact',
    p: [`We will update this page if anything changes; the date below shows the latest version. Questions: open an issue at ${ISSUES_URL}.`],
  },
];

export const about = {
  what: 'Stepwise Lab teaches algorithms, system design, networking, electronics, Arduino, Raspberry Pi and robotics through short lessons you step through, build in 3D and try out.',
  who: 'Made by manishekhawat and contributors as an independent, free project.',
  licence: 'App code: MIT licence. Lesson content: Creative Commons Attribution 4.0 (CC BY 4.0) — reuse it with credit.',
  trademarks: 'Arduino is a trademark of Arduino SA. Raspberry Pi is a trademark of Raspberry Pi Ltd. Stepwise Lab is not affiliated with or endorsed by either.',
  credits: 'Subjects inspired by free sites shared by @hackthecodeofficial (byte-sized-algorithms, designed-to-scale, protocol-explorer, electronics-101 by Dilum Sanjaya, learn-arduino and roverkit). Design pass after unslop by Damir Sokolovsky. Fonts: Geist (OFL). Icons: Lucide.',
  accuracy: 'Circuit labs are checked against the ngspice simulator; every lesson, quiz and scene is validated before it is published.',
};
