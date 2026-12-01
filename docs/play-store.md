# Play Store listing

## App details

- **App name:** Stepwise Lab
- **Package:** com.manishekhawat.stepwiselab
- **Category:** Education
- **Tags:** Education, Science, Engineering
- **Contact email:** (your support address)
- **Website:** https://manishekhawat.github.io/OpenLearningAlgos/
- **Privacy policy URL:** https://manishekhawat.github.io/OpenLearningAlgos/privacy

## Short description (80 characters max)

See how circuits, code and networks work, one step at a time. Free, no ads.

## Full description

Stepwise Lab shows how things work by taking them one step at a time.

Every lesson is a diagram you step through at your own pace, with a plain explanation beside it. Watch current flow round a circuit, a sort swap its numbers, or a packet hop across the internet, then check yourself with a short quiz.

SIX COURSES, 258 LESSONS
• Electronics: from a single battery and bulb to transistors, the 555 timer and logic gates
• Arduino and Raspberry Pi: blink, buttons, sensors, motors, I²C and a Wi-Fi rover
• Robotics: sense, think, act
• Algorithms: Big O, two pointers, sorting, trees, graphs and dynamic programming
• Networking: IP, DNS, TCP, HTTPS and Wi-Fi
• System design: caching, queues, sharding and real case studies

BUILD IT IN 3D
Electronics and maker circuits appear on a 3D breadboard. Follow the build steps part by part, then build the real thing on your desk. Turn real boards over and tap a number to learn what each part does.

TRY IT LIVE
Labs run a real circuit simulator: change the battery, the LED or the resistor and see the current it works out.

MADE FOR LEARNING
• A question and goals for every lesson, so you know what you will get from it
• Quizzes with explanations, including questions where you work out the number
• Links to what to read first, and related lessons in other courses
• Search, cheat sheets for each course and a components library with circuit symbols
• Dark mode, reduce motion, and large tap targets

PRIVATE BY DESIGN
No account, no ads, no tracking. Your progress stays on your phone. New lessons download in the background, signed so only genuine lessons are accepted.

Lessons are free to share under CC BY 4.0, and the app's code is open source (MIT).

## Graphics

- App icon: `assets/icon.png` (1024 × 1024; Play wants 512 × 512, so export it smaller)
- Feature graphic: `store/feature-graphic.png` (1024 × 500)
- Phone screenshots: `store/screenshot-1.png` … `screenshot-8.png` (1080 × 2340, captioned)

## Content rating questionnaire

- Category: Reference, News or Educational
- Violence, sexual content, language, controlled substances, gambling: none
- User-generated content or chat between users: no
- Shares location: no
- Expected rating: Everyone / PEGI 3

## Target audience

Ages 13 and over. The app is not designed for children under 13 (soldering, mains electricity and lithium batteries are discussed), and it does not collect personal data from anyone.

## Data safety form

- Does the app collect or share any of the required user data types? **No.**
- Is all data encrypted in transit? **Yes** (lessons download over HTTPS).
- Can users request deletion? Not applicable: nothing leaves the device. Settings › Reset progress clears local data.
- The camera is used only to show a 3D model over the live view. No images are stored or sent.
- Error reports are only sent if the user chooses to share them, through the phone's own share sheet.

## Permissions

- `CAMERA` – the optional desk view for 3D models.
- `INTERNET` – downloading new lessons.
- Blocked in the manifest: microphone, storage and draw-over-other-apps.

## Releasing

1. Tag a version: `git tag v5.0.0 && git push --tags`.
2. Download `StepwiseLab-N.aab` from the release.
3. Play Console › your app › Production (or Internal testing) › Create release › upload the .aab.
4. Play App Signing: choose "Use Google-generated key"; the upload key is the one in the GitHub secrets.
