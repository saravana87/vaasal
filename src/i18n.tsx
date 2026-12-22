import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

export type Lang = 'en' | 'ta'

const en = {
  'brand.name': 'Vaasal',
  'brand.meaning': 'Vaasal means doorstep',
  'nav.home': 'Today',
  'nav.draw': 'Draw',
  'nav.gallery': 'Gallery',
  'nav.about': 'About',
  'lang.switch': 'தமிழ்',
  'lang.switchLabel': 'Read this site in Tamil',

  'home.today': 'Today’s kolam',
  'home.send': 'Send it to someone',
  'home.practise': 'Practise it again',
  'season.margazhi': 'Margazhi',
  'season.pongal': 'Pongal',
  'home.draw': 'Draw a kolam',
  'home.replay': 'Watch it drawn',
  'home.how': 'How a kolam works',
  'home.step1.title': 'Dots first',
  'home.step1.text': 'Every kolam starts as a grid of dots, called pulli. The dots are never touched.',
  'home.step2.title': 'Cross or curl',
  'home.step2.text': 'Between two dots the line does one of two things: it crosses over, or it curls back around its own dot.',
  'home.step3.title': 'One line',
  'home.step3.text': 'The best kolams are a single line with no beginning and no end. Vaasal tells you when yours is.',
  'home.galleryTitle': 'Start from one of these',
  'home.galleryLink': 'See the whole gallery',

  'home.title': 'Learn to draw a kolam',
  'home.what':
    'A kolam is the rice flour pattern drawn at the door of Tamil homes every morning. A photo shows you the finished design. Vaasal shows you which way the line goes, so you can draw it yourself.',
  'home.follow': 'Try it: put a finger on the yellow dot and follow the line.',
  'home.help': 'How to use it',
  'home.do': 'What you can do here',
  'home.do.how': 'See how',
  'home.do.learn': 'Learn one',
  'home.do.learn.text':
    'Follow the line with your finger, in the order a hand draws it. When you know it, do it from memory.',
  'home.do.draw': 'Draw your own',
  'home.do.draw.text':
    'Tap between the dots. Vaasal tells you if it is one unbroken line, and can join it for you.',
  'home.do.trace': 'Keep one from a real door',
  'home.do.trace.text':
    'Take a photo of a kolam at home and trace it. You keep the line, not only the picture, so anyone can learn it later.',
  'home.do.send': 'Send it to someone',
  'home.do.send.text':
    'The whole kolam fits inside a link. They open it and see it being drawn. No app to install and no account.',
  'nav.help': 'Help',
  'learn.astray': 'Come back to the yellow dot. The line is waiting there.',
  'help.link': 'See how',
  'help.title': 'How to use Vaasal',
  'help.show': 'Show me',
  'help.who': 'Who it is for',
  'help.who.learn': 'You never learned, or you forgot',
  'help.who.learn.text': 'Practise one kolam with your finger until you can do it on the floor.',
  'help.who.away': 'You live away from home',
  'help.who.away.text': 'Open the kolam your family sends and see it being drawn, line by line.',
  'help.who.keep': 'Someone at home draws beautiful kolams',
  'help.who.keep.text': 'Trace them from photos, so the way they are drawn is not lost.',
  'help.learn.title': 'Learn a kolam',
  'help.learn.1': 'Open today’s kolam, or pick one from the gallery and press “{button}”.',
  'help.learn.2': 'Put a finger on the yellow dot and move along the faint line.',
  'help.learn.3': 'Lift your finger whenever you like. Carry on from the yellow dot.',
  'help.learn.4': 'When it feels easy, choose “{button}”.',
  'help.learn.caption': 'The yellow dot shows where the hand goes next',
  'help.learn.go': 'Learn today’s kolam',
  'help.draw.title': 'Draw your own',
  'help.draw.1': 'Open Draw and press “{button}” to start with an empty grid.',
  'help.draw.2':
    'Tap between two dots, or slide a finger across. The line crosses there and the two rings become one. Tap again to undo it.',
  'help.draw.3': 'The coloured box counts your lines. Press “{button}” if you want help.',
  'help.draw.4':
    '“{label}” repeats each tap on the other sides. Choose “{button}” to change one place at a time.',
  'help.trace.title': 'Keep a kolam from a photo',
  'help.trace.1': 'Take a photo with the whole kolam in it, in good light.',
  'help.trace.2': 'Open Draw, press “{button}” and choose your photo.',
  'help.trace.3': 'Set the layout and size until the number of dots is the same as in the photo.',
  'help.trace.4': 'Drag the four markers onto the outer dots, then press “{button}”.',
  'help.trace.5': 'Tap wherever the line crosses in your photo, then press “{button}”.',
  'help.trace.none': 'No kolam near you? Open Draw and press “{button}” to practise on ours.',
  'help.trace.caption1': 'Put the four markers on the outer dots',
  'help.trace.caption2': 'Then tap where the line crosses',
  'help.trace.go': 'Open Draw to trace one',
  'help.send.title': 'Send it, or show it to everyone',
  'help.send.1': 'Open any kolam and press “{a}” or “{b}”.',
  'help.send.2': 'The chat shows a picture of the kolam. Opening it shows the line being drawn.',
  'help.send.3': '“{button}” puts it where everyone can see it. Only this needs an account.',
  'help.send.caption': 'What they see in the chat',
  'help.trouble': 'If something does not work',
  'help.trouble.line': 'The line stops following my finger',
  'help.trouble.line.text': 'Your finger has moved off the line. Go back to the yellow dot and carry on from there.',
  'help.trouble.match': 'The yellow dots do not match my photo',
  'help.trouble.match.text':
    'Check the size first: count the dots in the longest row. Then move the markers again. A photo taken from above is easier than one from the side.',
  'help.trouble.fit': 'My kolam is a different kind',
  'help.trouble.fit.text':
    'For now Vaasal knows kolams where the line goes around the dots, on a square of dots or the diamond that goes 1-3-5-3-1. Flowers, lamps and coloured kolams are not there yet.',
  'help.trouble.gallery': 'The gallery takes time to open',
  'help.trouble.gallery.text': 'It sleeps when nobody is using it. The first visit can take a few seconds.',
  'help.trouble.still': 'The examples on this page do not move',
  'help.trouble.still.text':
    'Animations are switched off on your phone or computer. Press “{button}” under an example to see it.',

  'draw.title': 'Draw a kolam',
  'draw.hint': 'Tap between two dots, or slide a finger across. The line crosses over, or curls back.',
  'draw.options': 'Options',
  'draw.one': 'One unbroken line',
  'draw.oneNote': 'It has no beginning and no end.',
  'draw.many': '{n} separate lines',
  'draw.manyNote': 'Each colour is its own closed line.',
  'draw.join': 'Join into one line',
  'draw.joined': 'Changed {n} gaps to join the lines.',
  'draw.joinedBroke': 'Changed {n} gaps. The symmetry had to give a little.',
  'draw.dots': 'Dots',
  'draw.shape.diamond': 'Diamond',
  'draw.shape.square': 'Square',
  'draw.size': 'Size',
  'draw.smaller': 'Fewer dots',
  'draw.bigger': 'More dots',
  'draw.symmetry': 'Symmetry',
  'draw.sym.none': 'Off',
  'draw.sym.mirror': 'Left and right',
  'draw.sym.quad': 'Four sides',
  'draw.sym.spin': 'Pinwheel',
  'draw.sym.full': 'Eight-fold',
  'draw.surprise': 'Surprise me',
  'draw.clear': 'Dots only',
  'draw.undo': 'Undo',
  'draw.watch': 'Watch it drawn',
  'draw.stop': 'Stop',
  'draw.gap': 'Gap between row {r1} dot {c1} and row {r2} dot {c2}',
  'draw.gapCross': 'crossing',
  'draw.gapTurn': 'curl',
  'draw.canvasLabel': 'Kolam on a grid of {n} dots',

  'photo.pick': 'Trace a kolam from a photo',
  'photo.private': 'The photo stays on this phone. It is not uploaded anywhere.',
  'photo.step2.square': 'Drag the four markers onto the four corner dots.',
  'photo.step2.diamond': 'Drag the four markers onto the top, right, bottom and left dots.',
  'photo.confirm': 'Start tracing',
  'photo.remove': 'Remove the photo',
  'photo.opacity': 'Photo strength',
  'photo.bad': 'That file could not be opened as a picture.',
  'photo.sample': 'Try it with a sample picture',
  'photo.sampleHelp': 'No kolam near you? Practise on ours. It is a drawing, not a real doorstep.',
  'photo.sampleBad': 'The sample picture did not load. Check the internet and try again.',
  'photo.crossed': 'The markers are crossed over. Put them in order around the kolam.',
  'photo.alignLabel': 'Your photo, with four markers to place on the outer dots of the kolam',
  'photo.marker.tl': 'Marker for the top left dot',
  'photo.marker.tr': 'Marker for the top right dot',
  'photo.marker.br': 'Marker for the bottom right dot',
  'photo.marker.bl': 'Marker for the bottom left dot',
  'photo.marker.top': 'Marker for the top dot',
  'photo.marker.right': 'Marker for the right dot',
  'photo.marker.bottom': 'Marker for the bottom dot',
  'photo.marker.left': 'Marker for the left dot',

  'guide.count': 'Step {n} of {of}',
  'guide.expect': 'What you will see:',
  'guide.next': 'Next',
  'guide.back': 'Back',
  'guide.cancel': 'Cancel',
  'guide.finish': 'Finish',
  'guide.opening': 'Opening your photo…',
  'guide.choose': 'Choose a photo',
  'guide.choose.todo': 'Pick one with the whole kolam in it, in good light. All the outer dots must be inside the photo.',
  'guide.choose.expect': 'your photo opens on the board. It stays on this phone and is not uploaded anywhere.',
  'guide.choose.pick': 'Choose a photo',
  'guide.dots': 'Count the dots',
  'guide.dots.todo': 'Count the dots in your photo, then set the same shape and size here.',
  'guide.dots.sample': 'Our picture has 5 rows of 5 dots, so this is already set for you.',
  'guide.dots.expect': 'yellow dots on the photo. For now only the number matters.',
  'guide.markers': 'Move the four markers',
  'guide.markers.expect': 'every yellow dot sits on a dot in the photo.',
  'guide.trace': 'Tap where the line crosses',
  'guide.trace.todo': 'Where the line crosses between two dots, tap there or slide across.',
  'guide.trace.expect': 'two yellow rings join into one. When it matches the photo, press “{button}”.',
  'guide.trace.repeat': 'Repeat taps on every side',
  'guide.trace.count': 'The number goes down as you tap.',
  'guide.done': 'Your kolam is ready',
  'guide.done.text': 'Press “{button}” to see it, or send it to someone.',
  'guide.done.back': 'Back to the photo',
  'guide.done.close': 'Close',

  'learn.open': 'Learn to draw it',
  'learn.title': 'Learn this kolam',
  'learn.lead': 'Put a finger on the yellow dot and follow the line. Lift it whenever you like; the line waits for you.',
  'learn.help': 'Help',
  'learn.help.full': 'Show the line',
  'learn.help.next': 'Show a little ahead',
  'learn.help.none': 'From memory',
  'learn.step': 'Next move',
  'learn.back': 'Back a move',
  'learn.restart': 'Start again',
  'learn.hint': 'Show me the way',
  'learn.progress': 'How far you have drawn',
  'learn.nextLoop': 'That line is closed. The next one starts at the yellow dot.',
  'learn.done': 'You drew it.',
  'learn.doneTime': 'You drew it in {s} seconds.',
  'learn.doneOne': 'You drew it in 1 second.',
  'learn.harder': 'Again, with less help',
  'learn.onFloor': 'Now try it on the floor, with flour or chalk.',
  'learn.canvasLabel': 'Practice board with {n} dots',

  'share.title': 'Share',
  'share.copy': 'Copy link',
  'share.copied': 'Link copied',
  'share.whatsapp': 'Send on WhatsApp',
  'share.picture': 'Save picture',
  'share.native': 'Share',
  'share.text': 'I drew this kolam. Open it and watch the line being drawn.',
  'share.wall': 'Add to the gallery',

  'wall.title': 'Add this kolam to the gallery',
  'wall.lead':
    'Everyone who opens the gallery will see it, with the name you give. You can take it down whenever you like.',
  'wall.checking': 'Checking whether you are signed in…',
  'wall.off': 'The gallery cannot be reached right now.',
  'wall.offHelp': 'Your kolam is safe: it lives in its link. Please try the gallery again later.',
  'wall.back': 'Back to the kolam',
  'wall.artist': 'Your name',
  'wall.artistHelp': 'Shown under the kolam.',
  'wall.name': 'Name of the kolam',
  'wall.place': 'Town or village',
  'wall.optional': 'optional',
  'wall.doorstep': 'I saw this kolam on a real doorstep',
  'wall.doorstepHelp': 'Tick this if you copied it from one drawn at home, yours or someone else’s.',
  'wall.submit': 'Add to the gallery',
  'wall.sending': 'Adding…',
  'wall.done': 'Your kolam is in the gallery.',
  'wall.see': 'See the gallery',
  'wall.err.duplicate': 'You have already added this kolam.',
  'wall.err.limit': 'This account already has 60 kolams in the gallery. Remove one to add another.',
  'wall.err.signedOut': 'You have been signed out. Please sign in again.',
  'wall.err.failed': 'That did not work. Please try again in a moment.',
  'wall.remove': 'Remove',
  'wall.removeSure': 'Tap again to remove',
  'wall.removeFailed': 'Could not remove it. Please try again.',
  'wall.cardLabel': '{title}, by {artist}',

  'auth.why': 'An account is needed only to add to the gallery. Drawing and sharing need none.',
  'auth.new': 'New here',
  'auth.returning': 'I have an account',
  'auth.name': 'Your name',
  'auth.email': 'Email',
  'auth.password': 'Password',
  'auth.passwordHelp': 'At least 8 characters.',
  'auth.signUp': 'Create account',
  'auth.signIn': 'Sign in',
  'auth.working': 'One moment…',
  'auth.signedInAs': 'Signed in as {name}',
  'auth.signOut': 'Sign out',
  'auth.err.wrong': 'That email and password do not match.',
  'auth.err.exists': 'There is already an account with this email. Sign in instead.',
  'auth.err.password': 'The password must be 8 to 128 characters.',
  'auth.err.email': 'That does not look like an email address.',
  'auth.err.wait': 'Too many tries. Please wait a minute.',
  'auth.err.unreachable': 'The gallery cannot be reached right now.',
  'auth.err.failed': 'That did not work. Please try again.',

  'view.title': 'A kolam for you',
  'view.sub': 'Watch the line travel around the dots, then try it yourself with chalk, flour or a finger.',
  'view.play': 'Play',
  'view.pause': 'Pause',
  'view.replay': 'Start again',
  'view.speed': 'Speed',
  'view.slow': 'Slow',
  'view.normal': 'Normal',
  'view.fast': 'Fast',
  'view.scrub': 'Move along the line',
  'view.remix': 'Change this kolam',
  'view.facts': '{dots} dots · {lines}',
  'view.oneLine': 'one unbroken line',
  'view.nLines': '{n} lines',
  'view.bad': 'This link does not hold a kolam.',
  'view.badHelp': 'It may have been cut short when it was copied.',

  'gallery.title': 'Gallery',
  'gallery.lead': 'Open any kolam to watch it drawn, or change it into your own.',
  'gallery.starters': 'Starter patterns',
  'gallery.startersNote': 'Made by the Vaasal generator. Each is a single unbroken line.',
  'gallery.doorsteps': 'From real doorsteps',
  'gallery.doorstepsNote':
    'Kolams copied from real doorsteps will appear here. Draw one you have seen and add it to the gallery.',
  'gallery.drawn': 'Drawn on Vaasal',
  'gallery.drawnNote': 'Kolams people made here and chose to show.',
  'gallery.loading': 'Opening the gallery…',
  'gallery.resting': 'The gallery cannot be reached right now. The starter patterns below always work.',
  'gallery.dotsLabel': '{n} dots',

  'about.title': 'About Vaasal',
  'about.p1':
    'In Tamil homes the day begins at the doorstep. Someone sweeps it, sprinkles water, and draws a kolam with rice flour held between finger and thumb. By noon, feet, wind and ants have taken it away. The next morning there is a new one.',
  'about.p2':
    'The designs pass from mother to daughter by watching. A photo shows the finished pattern but not the order the line was drawn in, and that order is the part you need to learn it. Vaasal keeps the order.',
  'about.howTitle': 'How it works',
  'about.how1':
    'Vaasal stores a kolam as one yes-or-no answer for every gap between two dots: does the line cross here, or curl back? Everything else, the curves, the count of lines and the order they are drawn in, is worked out from those answers.',
  'about.how2': 'That is why a whole kolam fits in a short link. Nothing is uploaded to share one. The link is the kolam.',
  'about.how3':
    'The idea of reading kolams as rules is not new. Gift Siromoney and his colleagues at Madras Christian College described kolams with formal grammars in the 1970s, and Marcia Ascher wrote about the tradition for mathematicians. This site stands on their work.',
  'about.builtTitle': 'Built with',
  'about.built':
    'React and TypeScript, hosted on AWS Amplify. The drawing runs in your browser. The gallery and its sign-in are kept by the Amplify backend.',
  'about.openSource': 'See the code on GitHub',

  'footer.line': 'Made in Madurai.',
  'footer.code': 'Code on GitHub',
  'notfound.title': 'Nothing at this address',
  'notfound.back': 'Go to the start',
}

export type Key = keyof typeof en

const ta: Record<Key, string> = {
  'brand.name': 'வாசல்',
  'brand.meaning': 'வாசல் — வீட்டின் முன்வாயில்',
  'nav.home': 'இன்று',
  'nav.draw': 'கோலம் போட',
  'nav.gallery': 'தொகுப்பு',
  'nav.about': 'பற்றி',
  'lang.switch': 'English',
  'lang.switchLabel': 'இந்தத் தளத்தை ஆங்கிலத்தில் படிக்க',

  'home.today': 'இன்றைய கோலம்',
  'home.send': 'யாருக்காவது அனுப்புங்கள்',
  'home.practise': 'மீண்டும் பயிலுங்கள்',
  'season.margazhi': 'மார்கழி',
  'season.pongal': 'பொங்கல்',
  'home.draw': 'கோலம் போடுங்கள்',
  'home.replay': 'வரைவதைப் பாருங்கள்',
  'home.how': 'கோலம் எப்படி அமைகிறது',
  'home.step1.title': 'முதலில் புள்ளிகள்',
  'home.step1.text': 'ஒவ்வொரு கோலமும் புள்ளிகளில் தொடங்குகிறது. கோடு புள்ளிகளைத் தொடுவதில்லை.',
  'home.step2.title': 'குறுக்கே அல்லது வளைந்து',
  'home.step2.text': 'இரண்டு புள்ளிகளுக்கு நடுவே கோடு குறுக்கே கடக்கும், அல்லது தன் புள்ளியைச் சுற்றித் திரும்பும்.',
  'home.step3.title': 'ஒரே கோடு',
  'home.step3.text': 'சிறந்த கோலத்துக்குத் தொடக்கமும் முடிவும் இல்லை; அது ஒரே கோடு. உங்கள் கோலம் அப்படி இருக்கிறதா என்று வாசல் சொல்லும்.',
  'home.galleryTitle': 'இவற்றில் ஒன்றிலிருந்து தொடங்குங்கள்',
  'home.galleryLink': 'முழுத் தொகுப்பையும் பாருங்கள்',

  'home.title': 'கோலம் போடக் கற்றுக்கொள்ளுங்கள்',
  'home.what':
    'தமிழ் வீட்டு வாசலில் தினமும் அரிசி மாவால் போடுவது கோலம். புகைப்படம் முடிந்த கோலத்தைக் காட்டும். கோடு எந்த வழியில் செல்கிறது என்று வாசல் காட்டும்.',
  'home.follow': 'மஞ்சள் புள்ளியில் விரலை வைத்து, கோட்டைத் தொடருங்கள்.',
  'home.help': 'எப்படிப் பயன்படுத்துவது',
  'home.do': 'இங்கே என்ன செய்யலாம்',
  'home.do.how': 'எப்படி என்று பாருங்கள்',
  'home.do.learn': 'ஒரு கோலம் கற்கலாம்',
  'home.do.learn.text':
    'கை வரையும் அதே வரிசையில், விரலால் கோட்டைத் தொடருங்கள். பழகிய பிறகு நினைவிலிருந்து போடுங்கள்.',
  'home.do.draw': 'நீங்களே வரையலாம்',
  'home.do.draw.text':
    'புள்ளிகளுக்கு நடுவே தொடுங்கள். அது ஒரே தொடர் கோடா என்று வாசல் சொல்லும்; தேவைப்பட்டால் இணைத்தும் தரும்.',
  'home.do.trace': 'வீட்டு வாசல் கோலத்தைச் சேமிக்கலாம்',
  'home.do.trace.text':
    'வீட்டில் போட்ட கோலத்தைப் படம் எடுத்து, அதன் மேல் வரையுங்கள். படம் மட்டுமல்ல, கோடும் உங்களிடம் இருக்கும்; யாரும் பிறகு கற்கலாம்.',
  'home.do.send': 'யாருக்காவது அனுப்பலாம்',
  'home.do.send.text':
    'முழுக் கோலமும் ஓர் இணைப்பில் அடங்கும். அவர்கள் திறந்தால் கோலம் வரையப்படுவதைப் பார்ப்பார்கள். செயலியோ கணக்கோ தேவையில்லை.',
  'nav.help': 'உதவி',
  'learn.astray': 'மஞ்சள் புள்ளிக்குத் திரும்புங்கள். கோடு அங்கே காத்திருக்கிறது.',
  'help.link': 'எப்படி என்று பாருங்கள்',
  'help.title': 'வாசலை எப்படிப் பயன்படுத்துவது',
  'help.show': 'காட்டு',
  'help.who': 'யாருக்காக',
  'help.who.learn': 'கோலம் கற்கவில்லை, அல்லது மறந்துவிட்டது',
  'help.who.learn.text': 'தரையில் போட வரும் வரை, விரலால் ஒரு கோலத்தைப் பழகுங்கள்.',
  'help.who.away': 'வீட்டை விட்டுத் தொலைவில் இருக்கிறீர்கள்',
  'help.who.away.text': 'வீட்டிலிருந்து அனுப்பும் கோலத்தைத் திறந்து, அது வரையப்படுவதைப் பாருங்கள்.',
  'help.who.keep': 'வீட்டில் ஒருவர் அழகாகக் கோலம் போடுவார்',
  'help.who.keep.text': 'படத்தின் மேல் வரைந்து வையுங்கள்; அவர் போடும் முறை தொலைந்து போகாது.',
  'help.learn.title': 'ஒரு கோலம் கற்க',
  'help.learn.1':
    'இன்றைய கோலத்தைத் திறங்கள்; அல்லது தொகுப்பில் ஒன்றைத் தேர்ந்து “{button}” என்பதைத் தொடுங்கள்.',
  'help.learn.2': 'மஞ்சள் புள்ளியில் விரலை வைத்து, மங்கலான கோட்டின் மேல் நகருங்கள்.',
  'help.learn.3': 'எப்போது வேண்டுமானாலும் விரலை எடுக்கலாம். மஞ்சள் புள்ளியிலிருந்து தொடருங்கள்.',
  'help.learn.4': 'எளிதாக வந்த பிறகு “{button}” என்பதைத் தேர்ந்தெடுங்கள்.',
  'help.learn.caption': 'கை அடுத்து எங்கே செல்லும் என்பதை மஞ்சள் புள்ளி காட்டும்',
  'help.learn.go': 'இன்றைய கோலத்தைக் கற்க',
  'help.draw.title': 'நீங்களே வரைய',
  'help.draw.1':
    'வரையும் பக்கத்தைத் திறந்து, “{button}” என்பதைத் தொட்டு வெறும் புள்ளிகளுடன் தொடங்குங்கள்.',
  'help.draw.2':
    'இரண்டு புள்ளிகளுக்கு நடுவே தொடுங்கள், அல்லது விரலால் இழுங்கள். கோடு அங்கே குறுக்கே கடந்து, இரண்டு வளையங்கள் ஒன்றாகும். மீண்டும் தொட்டால் பழையபடி ஆகும்.',
  'help.draw.3':
    'எத்தனை கோடுகள் உள்ளன என்று வண்ணப் பெட்டி சொல்லும். உதவி வேண்டுமானால் “{button}” என்பதைத் தொடுங்கள்.',
  'help.draw.4':
    '“{label}” நீங்கள் தொடுவதை மற்ற பக்கங்களிலும் செய்யும். ஓர் இடத்தை மட்டும் மாற்ற “{button}” என்பதைத் தேர்ந்தெடுங்கள்.',
  'help.trace.title': 'படத்திலிருந்து கோலத்தைச் சேமிக்க',
  'help.trace.1': 'நல்ல வெளிச்சத்தில், முழுக் கோலமும் தெரியும்படி படம் எடுங்கள்.',
  'help.trace.2': 'வரையும் பக்கத்தைத் திறந்து, “{button}” என்பதைத் தொட்டுப் படத்தைத் தேர்ந்தெடுங்கள்.',
  'help.trace.3': 'படத்தில் உள்ள அதே எண்ணிக்கையில் புள்ளிகள் வரும் வரை அமைப்பையும் அளவையும் மாற்றுங்கள்.',
  'help.trace.4': 'நான்கு குறிகளையும் ஓரப் புள்ளிகள் மேல் இழுத்து வைத்து, “{button}” என்பதைத் தொடுங்கள்.',
  'help.trace.5': 'படத்தில் கோடு குறுக்கே கடக்கும் இடங்களில் எல்லாம் தொட்டு, பிறகு “{button}” என்பதைத் தொடுங்கள்.',
  'help.trace.none': 'அருகில் கோலம் இல்லையா? வரையும் பக்கத்தில் “{button}” என்பதைத் தொட்டு எங்கள் படத்தில் பழகுங்கள்.',
  'help.trace.caption1': 'நான்கு குறிகளை ஓரப் புள்ளிகள் மேல் வையுங்கள்',
  'help.trace.caption2': 'பிறகு கோடு கடக்கும் இடங்களில் தொடுங்கள்',
  'help.trace.go': 'படத்திலிருந்து வரையத் திறக்க',
  'help.send.title': 'அனுப்ப, அல்லது எல்லோருக்கும் காட்ட',
  'help.send.1': 'எந்தக் கோலத்தையும் திறந்து “{a}” அல்லது “{b}” என்பதைத் தொடுங்கள்.',
  'help.send.2': 'அனுப்பிய இடத்தில் கோலத்தின் படம் தெரியும். திறந்தால் கோடு வரையப்படுவதைப் பார்க்கலாம்.',
  'help.send.3': '“{button}” என்பது எல்லோரும் பார்க்கும் இடத்தில் வைக்கும். இதற்கு மட்டுமே கணக்கு தேவை.',
  'help.send.caption': 'அவர்களுக்கு இப்படித் தெரியும்',
  'help.trouble': 'ஏதாவது வேலை செய்யவில்லை என்றால்',
  'help.trouble.line': 'கோடு என் விரலைத் தொடரவில்லை',
  'help.trouble.line.text': 'விரல் கோட்டை விட்டு விலகிவிட்டது. மஞ்சள் புள்ளிக்குத் திரும்பி, அங்கிருந்து தொடருங்கள்.',
  'help.trouble.match': 'மஞ்சள் புள்ளிகள் என் படத்தோடு பொருந்தவில்லை',
  'help.trouble.match.text':
    'முதலில் அளவைப் பாருங்கள்: நீளமான வரிசையில் எத்தனை புள்ளிகள் என்று எண்ணுங்கள். பிறகு குறிகளை மீண்டும் வையுங்கள். பக்கத்திலிருந்து எடுத்த படத்தைவிட மேலிருந்து எடுத்த படம் எளிது.',
  'help.trouble.fit': 'என் கோலம் வேறு வகை',
  'help.trouble.fit.text':
    'இப்போதைக்கு, கோடு புள்ளிகளைச் சுற்றிச் செல்லும் கோலங்கள் மட்டுமே உள்ளன: சதுரப் புள்ளிகள், அல்லது 1-3-5-3-1 அமைப்பு. பூ, விளக்கு, வண்ணக் கோலங்கள் இன்னும் இல்லை.',
  'help.trouble.gallery': 'தொகுப்பு திறக்க நேரம் ஆகிறது',
  'help.trouble.gallery.text': 'யாரும் பயன்படுத்தாதபோது அது உறங்கும். முதல் முறை சில விநாடிகள் ஆகலாம்.',
  'help.trouble.still': 'இந்தப் பக்கத்தில் உள்ள எடுத்துக்காட்டுகள் நகரவில்லை',
  'help.trouble.still.text':
    'உங்கள் கைபேசியிலோ கணினியிலோ அசைவுகள் நிறுத்தப்பட்டுள்ளன. எடுத்துக்காட்டின் கீழ் உள்ள “{button}” என்பதைத் தொடுங்கள்.',

  'draw.title': 'கோலம் போடுங்கள்',
  'draw.hint':
    'இரண்டு புள்ளிகளுக்கு நடுவே தொடுங்கள், அல்லது விரலால் இழுங்கள். கோடு குறுக்கே கடக்கும், அல்லது வளைந்து திரும்பும்.',
  'draw.options': 'விருப்பங்கள்',
  'draw.one': 'ஒரே தொடர் கோடு',
  'draw.oneNote': 'இதற்குத் தொடக்கமும் இல்லை, முடிவும் இல்லை.',
  'draw.many': '{n} தனித்தனி கோடுகள்',
  'draw.manyNote': 'ஒவ்வொரு நிறமும் ஒரு தனிக் கோடு.',
  'draw.join': 'ஒரே கோடாக இணை',
  'draw.joined': 'கோடுகளை இணைக்க {n} இடங்கள் மாற்றப்பட்டன.',
  'draw.joinedBroke': '{n} இடங்கள் மாற்றப்பட்டன. சமச்சீர் சற்றுக் குறைந்தது.',
  'draw.dots': 'புள்ளிகள்',
  'draw.shape.diamond': 'சாய்சதுரம்',
  'draw.shape.square': 'சதுரம்',
  'draw.size': 'அளவு',
  'draw.smaller': 'புள்ளிகளைக் குறை',
  'draw.bigger': 'புள்ளிகளைக் கூட்டு',
  'draw.symmetry': 'சமச்சீர்',
  'draw.sym.none': 'இல்லை',
  'draw.sym.mirror': 'இடம் வலம்',
  'draw.sym.quad': 'நான்கு பக்கம்',
  'draw.sym.spin': 'சுழல்',
  'draw.sym.full': 'எட்டு பக்கம்',
  'draw.surprise': 'புதிய கோலம்',
  'draw.clear': 'புள்ளிகள் மட்டும்',
  'draw.undo': 'பின்செல்',
  'draw.watch': 'வரைவதைப் பாருங்கள்',
  'draw.stop': 'நிறுத்து',
  'draw.gap': 'வரிசை {r1} புள்ளி {c1}, வரிசை {r2} புள்ளி {c2} இடையே',
  'draw.gapCross': 'குறுக்கு',
  'draw.gapTurn': 'வளைவு',
  'draw.canvasLabel': '{n} புள்ளிக் கோலம்',

  'photo.pick': 'புகைப்படத்தைப் பார்த்துக் கோலம் வரைய',
  'photo.private': 'புகைப்படம் இந்தக் கைபேசியிலேயே இருக்கும். எங்கும் பதிவேற்றப்படாது.',
  'photo.step2.square': 'நான்கு குறிகளையும் நான்கு மூலைப் புள்ளிகள் மேல் இழுத்து வையுங்கள்.',
  'photo.step2.diamond': 'நான்கு குறிகளையும் மேல், வலது, கீழ், இடது ஓரப் புள்ளிகள் மேல் இழுத்து வையுங்கள்.',
  'photo.confirm': 'வரையத் தொடங்கு',
  'photo.remove': 'படத்தை நீக்கு',
  'photo.opacity': 'படத்தின் தெளிவு',
  'photo.bad': 'இந்தக் கோப்பைப் படமாகத் திறக்க முடியவில்லை.',
  'photo.sample': 'மாதிரிப் படத்தில் பழகுங்கள்',
  'photo.sampleHelp': 'அருகில் கோலம் இல்லையா? எங்கள் படத்தில் பழகுங்கள். இது வரைந்த படம், உண்மையான வாசல் அல்ல.',
  'photo.sampleBad': 'மாதிரிப் படம் வரவில்லை. இணையத்தைப் பார்த்துவிட்டு மீண்டும் முயலுங்கள்.',
  'photo.crossed': 'குறிகள் ஒன்றையொன்று கடந்துள்ளன. கோலத்தைச் சுற்றி வரிசையாக வையுங்கள்.',
  'photo.alignLabel': 'உங்கள் புகைப்படம்; கோலத்தின் ஓரப் புள்ளிகள் மேல் வைக்க நான்கு குறிகள்',
  'photo.marker.tl': 'மேல் இடது புள்ளிக்கான குறி',
  'photo.marker.tr': 'மேல் வலது புள்ளிக்கான குறி',
  'photo.marker.br': 'கீழ் வலது புள்ளிக்கான குறி',
  'photo.marker.bl': 'கீழ் இடது புள்ளிக்கான குறி',
  'photo.marker.top': 'மேல் புள்ளிக்கான குறி',
  'photo.marker.right': 'வலது புள்ளிக்கான குறி',
  'photo.marker.bottom': 'கீழ்ப் புள்ளிக்கான குறி',
  'photo.marker.left': 'இடது புள்ளிக்கான குறி',

  'guide.count': 'படி {n} / {of}',
  'guide.expect': 'இப்படித் தெரியும்:',
  'guide.next': 'அடுத்து',
  'guide.back': 'முந்தைய படி',
  'guide.cancel': 'வேண்டாம்',
  'guide.finish': 'முடிந்தது',
  'guide.opening': 'படம் திறக்கிறது…',
  'guide.choose': 'ஒரு படத்தைத் தேர்ந்தெடுங்கள்',
  'guide.choose.todo':
    'முழுக் கோலமும் தெரியும்படி, நல்ல வெளிச்சத்தில் எடுத்த படம் வேண்டும். ஓரப் புள்ளிகள் எல்லாம் படத்துக்குள் இருக்க வேண்டும்.',
  'guide.choose.expect': 'உங்கள் படம் பலகையில் திறக்கும். அது இந்தக் கைபேசியிலேயே இருக்கும்; எங்கும் பதிவேற்றப்படாது.',
  'guide.choose.pick': 'படத்தைத் தேர்ந்தெடு',
  'guide.dots': 'புள்ளிகளை எண்ணுங்கள்',
  'guide.dots.todo': 'படத்தில் உள்ள புள்ளிகளை எண்ணி, அதே அமைப்பையும் அளவையும் இங்கே தேர்ந்தெடுங்கள்.',
  'guide.dots.sample': 'எங்கள் படத்தில் 5 × 5 புள்ளிகள். இது ஏற்கெனவே தேர்வாகியுள்ளது.',
  'guide.dots.expect': 'படத்தின் மேல் மஞ்சள் புள்ளிகள். இப்போது எண்ணிக்கை மட்டும் போதும்.',
  'guide.markers': 'நான்கு குறிகளை நகர்த்துங்கள்',
  'guide.markers.expect': 'ஒவ்வொரு மஞ்சள் புள்ளியும் படத்தில் உள்ள ஒரு புள்ளியின் மேல் இருக்கும்.',
  'guide.trace': 'கோடு கடக்கும் இடம்',
  'guide.trace.todo': 'கோடு கடக்கும் இடத்தில், இரு புள்ளிகளுக்கு நடுவே தொடுங்கள் அல்லது இழுங்கள்.',
  'guide.trace.expect': 'இரு வளையங்கள் ஒன்றாகும். படத்தோடு ஒத்துப்போனதும் “{button}” என்பதைத் தொடுங்கள்.',
  'guide.trace.repeat': 'எல்லாப் பக்கங்களிலும் செய்',
  'guide.trace.count': 'நீங்கள் தொடத் தொட இந்த எண் குறையும்.',
  'guide.done': 'உங்கள் கோலம் தயார்',
  'guide.done.text': '“{button}” என்பதைத் தொட்டுப் பாருங்கள், அல்லது யாருக்காவது அனுப்புங்கள்.',
  'guide.done.back': 'படத்துக்குத் திரும்பு',
  'guide.done.close': 'மூடு',

  'learn.open': 'வரையக் கற்றுக்கொள்ளுங்கள்',
  'learn.title': 'இந்தக் கோலத்தைக் கற்றுக்கொள்ளுங்கள்',
  'learn.lead': 'மஞ்சள் புள்ளியில் விரலை வைத்து, கோட்டைத் தொடர்ந்து செல்லுங்கள். எப்போது வேண்டுமானாலும் விரலை எடுக்கலாம்; கோடு உங்களுக்காகக் காத்திருக்கும்.',
  'learn.help': 'உதவி',
  'learn.help.full': 'கோட்டைக் காட்டு',
  'learn.help.next': 'சற்று முன்னே காட்டு',
  'learn.help.none': 'நினைவிலிருந்து',
  'learn.step': 'அடுத்த அடி',
  'learn.back': 'ஒரு அடி பின்',
  'learn.restart': 'முதலிலிருந்து',
  'learn.hint': 'வழி காட்டு',
  'learn.progress': 'இதுவரை வரைந்த அளவு',
  'learn.nextLoop': 'அந்தக் கோடு முடிந்தது. அடுத்த கோடு மஞ்சள் புள்ளியில் தொடங்குகிறது.',
  'learn.done': 'நீங்களே வரைந்துவிட்டீர்கள்.',
  'learn.doneTime': '{s} விநாடிகளில் வரைந்துவிட்டீர்கள்.',
  'learn.doneOne': '1 விநாடியில் வரைந்துவிட்டீர்கள்.',
  'learn.harder': 'மீண்டும், குறைந்த உதவியுடன்',
  'learn.onFloor': 'இப்போது தரையில், மாவிலோ சாக்பீஸிலோ போட்டுப் பாருங்கள்.',
  'learn.canvasLabel': '{n} புள்ளிகள் கொண்ட பயிற்சிப் பலகை',

  'share.title': 'பகிர்',
  'share.copy': 'இணைப்பை நகலெடு',
  'share.copied': 'இணைப்பு நகலெடுக்கப்பட்டது',
  'share.whatsapp': 'WhatsApp-ல் அனுப்பு',
  'share.picture': 'படமாகச் சேமி',
  'share.native': 'பகிர்',
  'share.text': 'நான் போட்ட கோலம். திறந்து, கோடு வரைவதைப் பாருங்கள்.',
  'share.wall': 'தொகுப்பில் சேர்',

  'wall.title': 'இந்தக் கோலத்தைத் தொகுப்பில் சேர்க்க',
  'wall.lead':
    'தொகுப்பைத் திறக்கும் எல்லோரும் இதை நீங்கள் தரும் பெயருடன் பார்ப்பார்கள். எப்போது வேண்டுமானாலும் நீக்கலாம்.',
  'wall.checking': 'நீங்கள் உள்நுழைந்திருக்கிறீர்களா என்று பார்க்கிறோம்…',
  'wall.off': 'தொகுப்பை இப்போது அணுக முடியவில்லை.',
  'wall.offHelp':
    'உங்கள் கோலம் பாதுகாப்பாக உள்ளது: அது அதன் இணைப்பிலேயே இருக்கிறது. சிறிது நேரம் கழித்து மீண்டும் முயலுங்கள்.',
  'wall.back': 'கோலத்துக்குத் திரும்பு',
  'wall.artist': 'உங்கள் பெயர்',
  'wall.artistHelp': 'கோலத்தின் கீழே காட்டப்படும்.',
  'wall.name': 'கோலத்தின் பெயர்',
  'wall.place': 'ஊர்',
  'wall.optional': 'விருப்பம்',
  'wall.doorstep': 'இந்தக் கோலத்தை உண்மையான வாசலில் பார்த்தேன்',
  'wall.doorstepHelp':
    'உங்கள் வீட்டிலோ பிறர் வீட்டிலோ போட்ட கோலத்தைப் பார்த்து வரைந்திருந்தால் இதைத் தேர்ந்தெடுங்கள்.',
  'wall.submit': 'தொகுப்பில் சேர்',
  'wall.sending': 'சேர்க்கப்படுகிறது…',
  'wall.done': 'உங்கள் கோலம் தொகுப்பில் சேர்ந்துவிட்டது.',
  'wall.see': 'தொகுப்பைப் பாருங்கள்',
  'wall.err.duplicate': 'இந்தக் கோலத்தை நீங்கள் ஏற்கனவே சேர்த்துவிட்டீர்கள்.',
  'wall.err.limit':
    'இந்தக் கணக்கில் ஏற்கனவே 60 கோலங்கள் தொகுப்பில் உள்ளன. இன்னொன்றைச் சேர்க்க ஒன்றை நீக்குங்கள்.',
  'wall.err.signedOut': 'நீங்கள் வெளியேறிவிட்டீர்கள். மீண்டும் உள்நுழையுங்கள்.',
  'wall.err.failed': 'அது நடக்கவில்லை. சிறிது நேரத்தில் மீண்டும் முயலுங்கள்.',
  'wall.remove': 'நீக்கு',
  'wall.removeSure': 'நீக்க மீண்டும் தொடுங்கள்',
  'wall.removeFailed': 'நீக்க முடியவில்லை. மீண்டும் முயலுங்கள்.',
  'wall.cardLabel': '{title}, {artist}',

  'auth.why': 'தொகுப்பில் சேர்க்க மட்டுமே கணக்கு தேவை. கோலம் போடவும் பகிரவும் கணக்கு தேவையில்லை.',
  'auth.new': 'புதியவர்',
  'auth.returning': 'கணக்கு உள்ளது',
  'auth.name': 'உங்கள் பெயர்',
  'auth.email': 'மின்னஞ்சல்',
  'auth.password': 'கடவுச்சொல்',
  'auth.passwordHelp': 'குறைந்தது 8 எழுத்துகள்.',
  'auth.signUp': 'கணக்கு உருவாக்கு',
  'auth.signIn': 'உள்நுழை',
  'auth.working': 'ஒரு நிமிடம்…',
  'auth.signedInAs': '{name} ஆக உள்நுழைந்துள்ளீர்கள்',
  'auth.signOut': 'வெளியேறு',
  'auth.err.wrong': 'மின்னஞ்சலும் கடவுச்சொல்லும் பொருந்தவில்லை.',
  'auth.err.exists': 'இந்த மின்னஞ்சலில் ஏற்கனவே கணக்கு உள்ளது. உள்நுழையுங்கள்.',
  'auth.err.password': 'கடவுச்சொல் 8 முதல் 128 எழுத்துகள் இருக்க வேண்டும்.',
  'auth.err.email': 'இது மின்னஞ்சல் முகவரி போல் இல்லை.',
  'auth.err.wait': 'பல முறை முயன்றுவிட்டீர்கள். ஒரு நிமிடம் காத்திருங்கள்.',
  'auth.err.unreachable': 'தொகுப்பை இப்போது அணுக முடியவில்லை.',
  'auth.err.failed': 'அது நடக்கவில்லை. மீண்டும் முயலுங்கள்.',

  'view.title': 'உங்களுக்காக ஒரு கோலம்',
  'view.sub': 'கோடு புள்ளிகளைச் சுற்றிச் செல்வதைப் பாருங்கள்; பிறகு மாவிலோ சாக்பீஸிலோ நீங்களே போட்டுப் பாருங்கள்.',
  'view.play': 'இயக்கு',
  'view.pause': 'நிறுத்து',
  'view.replay': 'முதலிலிருந்து',
  'view.speed': 'வேகம்',
  'view.slow': 'மெதுவாக',
  'view.normal': 'சாதாரணம்',
  'view.fast': 'வேகமாக',
  'view.scrub': 'கோட்டின் வழியே நகர்த்து',
  'view.remix': 'இந்தக் கோலத்தை மாற்று',
  'view.facts': '{dots} புள்ளிகள் · {lines}',
  'view.oneLine': 'ஒரே தொடர் கோடு',
  'view.nLines': '{n} கோடுகள்',
  'view.bad': 'இந்த இணைப்பில் கோலம் இல்லை.',
  'view.badHelp': 'நகலெடுக்கும்போது இணைப்பு பாதியில் வெட்டுப்பட்டிருக்கலாம்.',

  'gallery.title': 'தொகுப்பு',
  'gallery.lead': 'எந்தக் கோலத்தையும் திறந்து வரைவதைப் பாருங்கள், அல்லது உங்களுடையதாக மாற்றுங்கள்.',
  'gallery.starters': 'தொடக்கக் கோலங்கள்',
  'gallery.startersNote': 'வாசல் தானாக உருவாக்கியவை. ஒவ்வொன்றும் ஒரே தொடர் கோடு.',
  'gallery.doorsteps': 'உண்மையான வாசல்களிலிருந்து',
  'gallery.doorstepsNote':
    'உண்மையான வாசல்களில் பார்த்து வரைந்த கோலங்கள் இங்கே தோன்றும். நீங்கள் பார்த்த ஒன்றை வரைந்து தொகுப்பில் சேருங்கள்.',
  'gallery.drawn': 'வாசலில் வரைந்தவை',
  'gallery.drawnNote': 'இங்கே வரைந்து, காட்ட விரும்பிச் சேர்த்த கோலங்கள்.',
  'gallery.loading': 'தொகுப்பு திறக்கிறது…',
  'gallery.resting': 'தொகுப்பை இப்போது அணுக முடியவில்லை. கீழே உள்ள தொடக்கக் கோலங்கள் எப்போதும் கிடைக்கும்.',
  'gallery.dotsLabel': '{n} புள்ளிகள்',

  'about.title': 'வாசல் பற்றி',
  'about.p1':
    'தமிழ் வீடுகளில் நாள் வாசலில் தொடங்குகிறது. வாசலைப் பெருக்கி, தண்ணீர் தெளித்து, விரல்களுக்கு நடுவே அரிசி மாவை எடுத்துக் கோலம் போடுகிறார்கள். மதியத்துக்குள் கால்களும் காற்றும் எறும்புகளும் அதை எடுத்துச் சென்றுவிடும். மறுநாள் காலை புதிய கோலம்.',
  'about.p2':
    'கோலங்கள் பார்த்துப் பார்த்தே அம்மாவிடமிருந்து மகளுக்குச் செல்கின்றன. புகைப்படம் முடிந்த கோலத்தைக் காட்டும்; கோடு எந்த வரிசையில் போனது என்பதைக் காட்டாது. கற்றுக்கொள்ள அந்த வரிசைதான் தேவை. வாசல் அந்த வரிசையைக் காக்கிறது.',
  'about.howTitle': 'இது எப்படி இயங்குகிறது',
  'about.how1':
    'இரண்டு புள்ளிகளுக்கு நடுவே உள்ள ஒவ்வொரு இடத்துக்கும் ஒரே கேள்வி: கோடு இங்கே குறுக்கே கடக்கிறதா, வளைந்து திரும்புகிறதா? வாசல் இந்தப் பதில்களை மட்டுமே சேமிக்கிறது. வளைவுகள், கோடுகளின் எண்ணிக்கை, வரையும் வரிசை எல்லாம் அவற்றிலிருந்து கணக்கிடப்படுகின்றன.',
  'about.how2': 'அதனால் ஒரு முழுக் கோலமும் ஒரு சிறிய இணைப்பில் அடங்குகிறது. பகிர எதையும் பதிவேற்றத் தேவையில்லை. இணைப்பே கோலம்.',
  'about.how3':
    'கோலங்களை விதிகளாகப் படிக்கும் எண்ணம் புதியதல்ல. 1970களில் சென்னை கிறித்தவக் கல்லூரியில் கிஃப்ட் சிரோமணியும் அவருடைய சக ஆய்வாளர்களும் கோலங்களை இலக்கண விதிகளால் விளக்கினர். மார்சியா ஆஷர் இந்த மரபைப் பற்றிக் கணிதவியலாளர்களுக்கு எழுதினார். இந்தத் தளம் அவர்களின் பணியை அடிப்படையாகக் கொண்டது.',
  'about.builtTitle': 'உருவாக்கப் பயன்பட்டவை',
  'about.built':
    'React, TypeScript; AWS Amplify-ல் இயங்குகிறது. வரைதல் உங்கள் உலாவியிலேயே நடக்கிறது. தொகுப்பும் அதன் உள்நுழைவும் Amplify பின்தளத்தில் உள்ளன.',
  'about.openSource': 'நிரலை GitHub-ல் பாருங்கள்',

  'footer.line': 'மதுரையில் உருவானது.',
  'footer.code': 'GitHub-ல் நிரல்',
  'notfound.title': 'இந்த முகவரியில் எதுவும் இல்லை',
  'notfound.back': 'தொடக்கத்துக்குச் செல்',
}

const STRINGS: Record<Lang, Record<Key, string>> = { en, ta }

export type Translate = (key: Key, vars?: Record<string, string | number>) => string

interface I18n {
  lang: Lang
  setLang: (lang: Lang) => void
  t: Translate
}

const I18nContext = createContext<I18n | null>(null)

const STORE_KEY = 'vaasal.lang'

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(STORE_KEY)
    if (saved === 'en' || saved === 'ta') return saved
  } catch {
    // Storage can be blocked; fall through to the browser's language.
  }
  return typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('ta') ? 'ta' : 'en'
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang)

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const setLang = useCallback((next: Lang) => {
    setLangState(next)
    try {
      localStorage.setItem(STORE_KEY, next)
    } catch {
      // Not saved; the choice still holds for this visit.
    }
  }, [])

  const value = useMemo<I18n>(() => {
    const t: Translate = (key, vars) => {
      let text = STRINGS[lang][key] ?? en[key]
      if (vars) for (const [name, v] of Object.entries(vars)) text = text.replace(`{${name}}`, String(v))
      return text
    }
    return { lang, setLang, t }
  }, [lang, setLang])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18n {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider')
  return ctx
}
