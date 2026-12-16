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
  'home.follow': 'Put a finger on the yellow dot and follow the line.',
  'home.what':
    'A kolam is one line of rice flour, looped around a grid of dots on the doorstep every morning. This is today’s.',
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

  'draw.title': 'Draw a kolam',
  'draw.hint': 'Tap between two dots. The line crosses over, or curls back.',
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

  'photo.title': 'From a photo',
  'photo.pick': 'Trace a kolam from a photo',
  'photo.private': 'The photo stays on this phone. It is not uploaded anywhere.',
  'photo.alignTitle': 'Line up the dots',
  'photo.step1': 'Set the dot layout and size below to match the kolam in the photo.',
  'photo.step2.square': 'Drag the four markers onto the four corner dots.',
  'photo.step2.diamond': 'Drag the four markers onto the top, right, bottom and left dots.',
  'photo.step3': 'When the yellow dots sit on the dots in the photo, start tracing.',
  'photo.confirm': 'Start tracing',
  'photo.realign': 'Move the markers',
  'photo.remove': 'Remove the photo',
  'photo.opacity': 'Photo strength',
  'photo.traceHint': 'Tap between two dots wherever the line crosses in the photo.',
  'photo.bad': 'That file could not be opened as a picture.',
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

type Key = keyof typeof en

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
  'home.follow': 'மஞ்சள் புள்ளியில் விரலை வைத்து, கோட்டைத் தொடர்ந்து செல்லுங்கள்.',
  'home.what':
    'கோலம் என்பது தினமும் காலையில் வாசலில் புள்ளிகளைச் சுற்றி அரிசி மாவால் வரையும் ஒரே கோடு. இது இன்றைய கோலம்.',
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

  'draw.title': 'கோலம் போடுங்கள்',
  'draw.hint': 'இரண்டு புள்ளிகளுக்கு நடுவே தொடுங்கள். கோடு குறுக்கே கடக்கும், அல்லது வளைந்து திரும்பும்.',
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

  'photo.title': 'புகைப்படத்திலிருந்து',
  'photo.pick': 'புகைப்படத்தைப் பார்த்துக் கோலம் வரைய',
  'photo.private': 'புகைப்படம் இந்தக் கைபேசியிலேயே இருக்கும். எங்கும் பதிவேற்றப்படாது.',
  'photo.alignTitle': 'புள்ளிகளைப் பொருத்துங்கள்',
  'photo.step1': 'புகைப்படத்தில் உள்ள கோலத்துக்கு ஏற்ப, கீழே புள்ளி அமைப்பையும் அளவையும் தேர்ந்தெடுங்கள்.',
  'photo.step2.square': 'நான்கு குறிகளையும் நான்கு மூலைப் புள்ளிகள் மேல் இழுத்து வையுங்கள்.',
  'photo.step2.diamond': 'நான்கு குறிகளையும் மேல், வலது, கீழ், இடது ஓரப் புள்ளிகள் மேல் இழுத்து வையுங்கள்.',
  'photo.step3': 'மஞ்சள் புள்ளிகள் படத்தில் உள்ள புள்ளிகள் மேல் அமர்ந்ததும் வரையத் தொடங்குங்கள்.',
  'photo.confirm': 'வரையத் தொடங்கு',
  'photo.realign': 'குறிகளை நகர்த்து',
  'photo.remove': 'புகைப்படத்தை நீக்கு',
  'photo.opacity': 'புகைப்படத்தின் தெளிவு',
  'photo.traceHint': 'படத்தில் கோடு குறுக்கே கடக்கும் இடங்களில், இரண்டு புள்ளிகளுக்கு நடுவே தொடுங்கள்.',
  'photo.bad': 'இந்தக் கோப்பைப் படமாகத் திறக்க முடியவில்லை.',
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
