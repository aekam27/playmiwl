// Original fictional collectibles. Every row has its own concept, joke and art direction.
// title | caption | principal prop | companion prop | Miwl pose
export const CATEGORIES=Object.freeze({certificate:'Absurd achievement certificate',art:'Owl mini-art',invention:'Useless invention',title:'Honorary title',comic:'Tiny comic',postcard:'Fantasy postcard'});
const collections={
certificate:`
Gravity Negotiation Diploma|For presenting gravity with nine appeals. It rejected eight on principle.|anchor|scroll|lecture
Certified Gap Inspector|You checked the gap from both sides, including the bottom.|bridge|magnifier|peek
The Almost Landing Medal|Awarded for touching the platform in spirit.|target|feather|float
Advanced Flag Diplomacy|The flag finally agreed to acknowledge your existence.|flag|teacup|bow
Doctorate in Falling Upward|Your argument had lift. The conclusion had a floor.|balloon|book|float
Distinguished Checkpoint Hugger|For finding one green light and developing an attachment.|beacon|heart|hug
Honorary Cloud Weightlifter|Successfully raised a cloud that was already floating.|cloud|barbell|lift
Excellence in Button Optimism|You pressed Jump with the confidence of a very tall ladder.|button|ladder|point
The Ninth Time Lucky Plaque|Eight platforms requested references. The ninth accepted vibes.|stairs|star|stand
Professional Pebble Detour|For making a scenic route out of a three-pixel inconvenience.|pebble|map|walk
Keeper of the Unbroken Pencil|The plan snapped. The pencil remains technically available.|pencil|shield|guard
Certified Moon Polisher|For removing one imaginary fingerprint from the night sky.|moon|brush|reach
Outstanding Sock Recovery|Both socks returned from the void. Physics is investigating.|sock|portal|peek
Master of Delayed Descent|You fell, but only after making the air uncomfortable.|parachute|clock|float
Diploma in Quiet Roaring|A tiny victory with excellent indoor volume.|megaphone|flower|bow
The Patient Trap-Watcher|You waited for the spikes to finish their little performance.|spike|hourglass|sit
Above Average Floor Research|Fieldwork included extensive contact with the field.|ruler|sprout|lecture
Exceptional U-Turn Technique|You changed direction before the cliff could offer feedback.|arrow|cliff|walk
Order of the Spare Feather|For arriving slightly rumpled and still recognisably an owl.|feather|medal|stand
Bachelor of Small Leaps|No leap was historic. All of them were necessary.|spring|book|jump
Certified Echo Collector|You said hello to the pit. It was surprisingly supportive.|jar|mountain|listen
The Unnecessary Map Award|For drawing directions to a flag visible from here.|map|flag|lecture
Excellence in Restart Etiquette|You greeted the starting platform like an old acquaintance.|door|flower|wave
Master of Pocket Thunder|A whole storm, filed under minor inconvenience.|cloud|jar|hug
The Balanced Biscuit Prize|You crossed a bridge without losing the decorative biscuit.|bridge|cookie|balance
Certified Ladder Skeptic|You climbed it while asking some very fair questions.|ladder|question|peek
Diploma in Orange Avoidance|You distinguished the orange flag from the other orange mistake.|spike|flag|point
The Gentle Landing Seal|The floor has requested this version of you more often.|pillow|seal|sit
Certified Horizon Approacher|You got closer. The horizon is refusing to confirm.|sun|compass|walk
Excellence in Pause Timing|You interrupted absolutely nothing at exactly the right moment.|pause|clock|sit
The Stubborn Seed Ribbon|For continuing to grow in a pot labelled probably not.|sprout|ribbon|hug
Master of Tiny Repairs|One bandage. Several ambitious theories.|bandage|gear|lecture
The Floating Hat Citation|Your hat remained airborne longer than the plan.|hat|balloon|reach
Certified Puddle Astronomer|You discovered a moon in a puddle. Very economical telescope.|puddle|telescope|peek
Award for Polite Collisions|You apologised to a wall that has learned nothing.|wall|flower|bow
The Single Pixel Margin|For landing where the ruler needed a second opinion.|ruler|target|balance
Distinguished Wrong-Way Explorer|You found a route. It just preferred a different destination.|sign|compass|walk
Master of Improvised Wings|You brought a paper fan to an aerodynamic disagreement.|fan|feather|float
Certified Rock Encourager|The rock has not moved, but morale is excellent.|pebble|megaphone|lecture
The Remarkably Dry Umbrella|For keeping the umbrella dry by standing under a cloud indoors.|umbrella|cloud|guard
Diploma in Portal Manners|You knocked before entering a hole in reality.|portal|bell|bow
The Extra Step Distinction|The finish line was there. You added punctuation.|stairs|flag|jump
Certified Moss Consultant|You recommended softer landings. The moss agreed immediately.|moss|clipboard|sit
The Compass Forgiveness Medal|North was a suggestion, and you treated it as one.|compass|heart|hug
Advanced Bubble Preservation|You escorted a bubble through a game with corners.|bubble|shield|guard
The Accidental Acrobat Scroll|Your landing had no business being that dramatic.|hoop|scroll|jump
Certified Rain Counter|You counted seven drops, then the cloud changed the question.|rain|abacus|point
The Very Small Parade|One owl, one kazoo, a completely disproportionate achievement.|kazoo|ribbon|walk
Master of Unfinished Bridges|You supplied the missing section with optimism and a jump.|bridge|spring|jump
Certificate of Coming Back|For returning after the floor made a persuasive argument.|door|anchor|wave
`,
art:`
Miwl and the Borrowed Moon|He borrowed the moon for better reading light. Due back before dawn.|moon|book|read
Tea at the Edge|The view is dramatic. The tea is deliberately ordinary.|teacup|cliff|sit
The Pencil Lighthouse|A pencil became a lighthouse. Finally, a plan with a point.|pencil|lighthouse|guard
Cloud on a Lead|Taking the weather for a walk. It keeps stopping to drizzle.|cloud|leash|walk
Pocket-Sized Stargazer|A telescope aimed at one star, with no plans to scale up.|telescope|star|peek
The Mushroom Reading Room|The roof is a mushroom. The book is still overdue to nobody.|mushroom|book|read
An Owl-Sized Orchestra|A kazoo solo for an audience of one extremely polite fern.|kazoo|fern|stand
The Umbrella Garden|He planted an umbrella. The shade arrived before the roots.|umbrella|sprout|sit
Night Shift at the Puddle|Miwl keeps the reflected moon company until the water wakes.|puddle|moon|sit
The Balloon Anchor|An anchor on a balloon. Both objects are reconsidering their careers.|balloon|anchor|float
Post from the Stars|A letter arrived with no return address and excellent glitter.|envelope|star|read
The Pebble Portrait|The sitter has held the same pose for an impressive interval.|easel|pebble|draw
Miwl Mends a Rainbow|One bandage on the sky. No further structural questions.|rainbow|bandage|reach
Breakfast with a Comet|The comet brought speed. Miwl brought a biscuit.|comet|cookie|sit
The Tiny Observatory|A jar full of stars, carefully labelled do not shake.|jar|telescope|peek
Ladder to a Nap|He climbed all this way to become less ambitious.|ladder|pillow|sleep
The Floating Library|Books drift past. Miwl is judging them by their buoyancy.|book|cloud|read
The Shell Telephone|The sea keeps calling. It has one very long thing to say.|shell|telephone|listen
The Moss Throne|A soft seat for someone with no jurisdiction whatsoever.|moss|crown|sit
Miwl Waters the Moon|It looked a little crescent. Worth a try.|wateringcan|moon|reach
The Paper Boat Captain|A puddle expedition with no room for a second biscuit.|boat|cookie|balance
Small Sun, Big Scarf|The sun is decorative. The scarf is doing the actual work.|sun|scarf|hug
The Question Kite|It flies best when nobody answers it.|kite|question|reach
The Feather Museum|One feather. Several hours of thoughtful arrangement.|feather|frame|lecture
Snow Globe Picnic|The weather is contained. The sandwich is hypothetical.|snowglobe|basket|sit
The Quiet Bell|Miwl rings it very carefully so the silence can continue.|bell|pillow|listen
A Staircase of Toast|A staircase with excellent crumbs and questionable engineering.|toast|stairs|jump
The Compass Nest|Every direction points toward staying comfortable.|compass|nest|sleep
The Lantern Orchard|The fruit is bright, warm, and definitely not edible.|lantern|tree|reach
Miwl Paints the Rain|Each drop gets a tiny compliment and a dab of colour.|brush|rain|draw
The Origami Mountain|He folded a mountain because walking to one felt excessive.|paper|mountain|stand
The Bubble Balcony|The view is temporary. So is the balcony.|bubble|railing|balance
The Winding Road Reader|The path can wait until the end of this chapter.|road|book|read
The Acorn Astronaut|A very small spacecraft with strong autumnal branding.|acorn|planet|float
Miwl and the Spare Door|A door with no wall. The breeze appreciates the flexibility.|door|wind|wave
A Crown for the Cactus|It asked for nothing and received a ceremonial hat.|cactus|crown|bow
The Sock Constellation|Missing laundry has finally found a purpose.|sock|star|point
The Hourglass Beach|An entire seaside made from someone else's waiting.|hourglass|shell|sit
The Teacup Ferry|Crossings depart whenever the spoon stops spinning.|teacup|boat|balance
The Unfolding Map|He found himself on the map. Very small drawing, excellent likeness.|map|magnifier|peek
The Sleepy Windmill|It turned once, felt productive, and settled down.|windmill|pillow|sleep
A Bridge for a Snail|Miwl will wait. The snail has packed snacks.|bridge|snail|guard
The Crayon Sunset|The sky ran out of orange. Miwl had a spare.|crayon|sun|draw
The Button Moonwalk|One small step for an owl, one loud click for a button.|button|moon|jump
The Velvet Void|The void got a rug. Still a void, noticeably cosier.|portal|rug|sit
The Friendly Lightning Rod|Miwl offers the thunder a cup of tea first.|lightning|teacup|bow
The Feather Ferris Wheel|A wheel powered by the suggestion of a breeze.|wheel|feather|float
Miwl Repairs Tomorrow|A clock, a screwdriver, and no useful understanding of time.|clock|screwdriver|peek
The Lantern Fish Pond|The fish brought its own lamp. An unusually prepared fish.|fish|lantern|listen
The Last Page Nest|The story ends with somewhere soft to sit.|nest|book|sleep
`,
invention:`
The Portable Horizon|Carry a distant destination so it can remain distant wherever you go.|horizon|suitcase|walk
Automatic Pebble Applauder|Detects a stationary pebble and celebrates its continued commitment.|pebble|clap|lecture
The Anti-Gravity Paperweight|Keeps your papers exactly where they were not.|paper|balloon|float
The Umbrella Dryer Umbrella|Protects a wet umbrella from the inconvenience of more weather.|umbrella|fan|guard
The Whisper Amplifier|Makes a whisper loud enough to defeat the entire purpose.|megaphone|shell|listen
The Self-Losing Compass|Points directly toward the last place you would look.|compass|portal|peek
The Cloud Iron|Removes wrinkles from clouds that nobody had noticed.|cloud|iron|reach
The Backwards Binoculars|Bring your goals further away, in startling clarity.|binoculars|flag|peek
The Biscuit Seatbelt|For snacks that have expressed interest in sudden acceleration.|cookie|belt|guard
The Puddle Elevator|Moves puddles upstairs. Creates a separate problem on arrival.|puddle|lift|point
The Solar Moon Lamp|A moon powered by sunlight. Astronomy with extra steps.|moon|solar|lecture
The Pause Button Pedestal|A decorative stand for doing absolutely nothing, more deliberately.|pause|pedestal|sit
The Thought Umbrella|Keeps a single question from getting rained on by another.|question|umbrella|guard
The Feather Anvil|For flattening things without the risk of actually flattening them.|feather|anvil|lift
The Infinite Stair Counter|Records one more step every time you decide this is enough.|stairs|abacus|walk
The Gravity Receipt Printer|Provides a receipt for every fall. Returns remain unavailable.|anchor|receipt|lecture
The Snail Speedometer|Measures progress in highly encouraging decimal places.|snail|gauge|peek
The Portable Echo Jar|Say something once. Carry the awkward repetition home.|jar|megaphone|hug
The Clock Snooze Sundial|Accurate only when the sun can be bothered.|sun|clock|sleep
The Map Folding Map|Instructions for folding the instructions. Bring a second table.|map|paper|read
The Bubble Doorstop|Holds a door open until the moment it becomes useful.|bubble|door|guard
The Silent Kazoo|All the posture of a solo, none of the consequences.|kazoo|zipper|stand
The Moss Polisher|Gives nature a finish it has explicitly declined.|moss|brush|draw
The Pocket Lighthouse|Warns nearby crumbs about your approaching biscuit.|lighthouse|cookie|point
The Adjustable Cliff|Raise the stakes without changing the scenery.|cliff|ruler|lecture
The Wind Sorting Fan|Separates a breeze into smaller, less decisive breezes.|wind|fan|reach
The Rain Bookmark|Remembers which drop you were on before the weather continued.|rain|book|read
The Telescope for Socks|Find missing socks, provided they are visible from space.|telescope|sock|peek
The Reusable Surprise Box|Contains the same surprise. Astonishment sold nowhere.|box|spring|jump
The Ladder Folding Ladder|Climbs high enough to fold itself out of reach.|ladder|hinge|reach
The Pillow Megaphone|Announces bedtime in a voice that defeats the pillow.|pillow|megaphone|sleep
The Flag Translator|Translates a waving flag into other kinds of waving.|flag|dictionary|wave
The Acorn Umbrella Stand|Stores one very small umbrella for an extremely local storm.|acorn|umbrella|sit
The Paper Boat Anchor Pump|Inflates the anchor until the boat becomes confused.|boat|pump|balance
The Moon Phase Stapler|Keeps a crescent together until the rest turns up.|moon|stapler|lecture
The Indoor Rainbow Tap|Produces one rainbow and a concerning shortage of plumbing.|rainbow|tap|point
The Question Mark Straightener|Turns a question into a line. Answers remain your problem.|question|iron|draw
The Portable Wall Corner|Now you can walk into a corner in an open field.|wall|suitcase|walk
The Cloud Crumb Catcher|Collects fragments of weather for a later drizzle.|cloud|basket|hug
The Star Dustpan|For tidying up after a very small supernova.|star|dustpan|bow
The Self-Portrait Mirror Cover|An elegant solution to being in your own reflection.|mirror|curtain|peek
The Toast Landing Gear|Keeps toast upright while it considers both sides.|toast|wheel|balance
The Tree Leaf Counter|Accurate until autumn, wind, or a tree gets involved.|tree|abacus|lecture
The Comet Handbrake|An optimistic lever attached to a very committed object.|comet|lever|guard
The Doorbell for Portals|Gives reality a moment to tidy up before you enter.|portal|bell|point
The Portable North Pole|A tiny pole marked north. Installation determines accuracy.|pole|compass|stand
The Pencil Parachute|For ideas that leave the desk faster than expected.|pencil|parachute|float
The Invisible Ink Lantern|Illuminates precisely none of what you have written.|lantern|ink|read
The Bridge Shrinking Kit|Reduces a bridge to a gap. Assembly was the good part.|bridge|screwdriver|peek
The Cloud Storage Basket|Stores actual clouds. Capacity depends on the breeze.|basket|cloud|hug
`,
title:`
Grand Custodian of the Wobbly Bridge|Your ceremonial domain sways gently and makes no promises.|bridge|crown|balance
Baron of the Spare Button|One button, no machine, unlimited dignity.|button|medal|bow
Duchess of the Tiny Detour|All roads lead somewhere. Yours takes a moment first.|road|crown|walk
Keeper of the Moon's Teaspoon|A celestial responsibility of almost no measurable weight.|moon|spoon|guard
Admiral of the Puddle Fleet|Three paper boats. A stirringly small horizon.|boat|puddle|stand
Knight of the Soft Landing|Your shield is a pillow. Finally, sensible equipment.|shield|pillow|guard
Count of Uncounted Stars|You reached seven and sensibly declared the rest decorative.|star|abacus|point
Ambassador to the Cactus|Diplomatic relations remain a little prickly.|cactus|envelope|bow
Chancellor of the Loose Feather|The feather goes where it likes. You handle the title.|feather|scroll|float
Warden of the Biscuit Vault|The vault is a jar. Security is mostly self-control.|cookie|lock|guard
Duke of the Sideways Ladder|A promotion in height, once orientation is resolved.|ladder|arrow|balance
Oracle of the Slight Breeze|Your prophecies include possibly and a light rustling.|wind|crystal|listen
The Right Honourable Pebble|A title shared with a rock. Neither of you requested it.|pebble|hat|sit
Marquess of Mild Thunder|A distant rumble, delivered with considerate timing.|cloud|bell|stand
Sovereign of the Empty Frame|A royal portrait with room for interpretation.|frame|crown|peek
Guardian of the Last Crumb|The realm is small, but crunchy.|crumb|shield|guard
Archduke of the Paper Mountain|Your peak folds flat for convenient travel.|mountain|paper|stand
Steward of the Wandering Sock|Custody is temporary. The sock has other plans.|sock|leash|walk
Captain of the Stationary Comet|A comet enjoying a thoroughly deserved pause.|comet|anchor|sit
Regent of the Bubble Balcony|Your reign lasts until someone says pop.|bubble|crown|balance
Keeper of the Quiet Kazoo|A powerful instrument, responsibly unused.|kazoo|lock|listen
Earl of the Extra Step|One small step beyond the point, ceremonially recognised.|stairs|medal|jump
High Librarian of the Cloud|The shelves drift. The reading remains excellent.|cloud|book|read
Viscount of the Crooked Compass|You navigate by confidence and occasional landmarks.|compass|hat|walk
Defender of the Sleepy Seed|A small shield for a sprout with an unhurried schedule.|sprout|shield|guard
Mayor of the Moss Cushion|One soft seat. An exceptionally short parade.|moss|ribbon|sit
Astronomer of the Teacup|You found a constellation in the leaves. It says tea.|teacup|telescope|peek
Champion of the Unopened Door|You could enter. The anticipation is doing nicely.|door|medal|stand
Keeper of the Pencil Forest|Every tree has a point. Some are making it repeatedly.|pencil|tree|draw
Dame of the Driftwood Throne|The throne floats. Royal posture is recommended.|wood|crown|balance
Warden of the Friendly Void|The abyss has a welcome mat and very little else.|portal|rug|wave
Master of the Bell's Daydream|It imagines ringing. You let it finish.|bell|cloud|sleep
Duke of the Unfurled Map|Your territory is mostly folds and one promising smudge.|map|ink|read
Herald of the Delayed Rainbow|Seven colours, arriving when they are ready.|rainbow|horn|wave
Patron of the Tiny Telescope|A grand vision with a very narrow viewing hole.|telescope|ribbon|peek
The Illustrious Hat Stand|A title of distinction. Also, please hold this hat.|hat|pole|stand
Marshal of the Slow Snail|The procession begins now. Its ending is aspirational.|snail|flag|walk
Lord of the Lantern Moths|Your subjects are extremely focused on infrastructure.|lantern|moth|guard
Keeper of the Rain's Rhythm|The rain ignores the beat. You conduct anyway.|rain|baton|lecture
Princess of the Paper Crown|The crown is folded. The dignity is not.|crown|paper|bow
Commodore of the Bath-Time Moon|Your moon reflects in a tub. Admiralty approves of the bubbles.|moon|tub|sit
Warden of the Wind's Scarf|You keep losing it in exactly the expected direction.|scarf|wind|reach
High Inspector of the Hollow Acorn|The inspection found considerable potential and no furniture.|acorn|magnifier|peek
The Esteemed Crayon Navigator|Your route is orange. Your destination is a drawing.|crayon|compass|draw
Keeper of the Sunset Switch|Flip it gently. The sky is trying to finish a gradient.|sun|switch|point
Duke of the Infinite Picnic|The basket contains another basket. Lunch remains theoretical.|basket|basket|sit
Envoy to the Sleeping Volcano|You delivered the message quietly and left a note.|volcano|envelope|bow
The Ceremonial Spring Tester|Your title has considerable bounce and no authority.|spring|medal|jump
Guardian of the Cloud's Shadow|A patch of shade with a tendency to wander.|cloud|shadow|walk
Sovereign of One More Try|A paper crown for refusing to let the floor write the ending.|crown|flag|wave
`,
comic:`
The Interview with Gravity|Miwl: Can we negotiate? / Gravity: Down. / Miwl: Very concise.|anchor|scroll|lecture
The Flag's Review|Miwl: I arrived! / Flag: Try again. / Miwl: I have notes.|flag|clipboard|point
A Very Short Expedition|Packed a map. / Crossed a puddle. / Requested a larger map.|map|puddle|walk
The Flying Lesson|Miwl studied a feather. / Tried being lighter. / Kept the feather anyway.|feather|book|float
The Helpful Sign|Sign: This way. / Miwl followed it. / The sign felt useful.|sign|road|walk
The Echo Debate|Miwl: Hello? / Pit: Hello? / Both: Excellent point.|cliff|megaphone|listen
The Moon's Receipt|Borrowed one moon. / Kept the receipt. / Return window: dawn.|moon|receipt|read
The Biscuit Plan|Draw a bridge. / Cross the bridge. / Eat the drawing biscuit.|bridge|cookie|draw
The Cloud Pet|Adopted a cloud. / Named it Maybe. / Maybe rained indoors.|cloud|leash|hug
The Quiet Concert|Miwl lifted a kazoo. / The fern leaned in. / A leaf applauded.|kazoo|fern|stand
The Pencil's Opinion|Miwl: Any ideas? / Pencil: Stay sharp. / Miwl: Unhelpfully literal.|pencil|question|listen
The Ladder Shortcut|Brought a ladder. / Placed it sideways. / Invented a bridge.|ladder|bridge|balance
The Brave Bubble|Bubble: Follow me. / Miwl: Into the spikes? / Bubble: New plan.|bubble|spike|guard
The Compass Argument|Compass: North. / Miwl: Biscuit. / Compass: Fair.|compass|cookie|point
The Small Parade|Raised a flag. / Walked two steps. / Parade successfully concluded.|flag|ribbon|walk
The Moon Garden|Planted a moonbeam. / Watered it carefully. / Grew a wet patch.|wateringcan|puddle|peek
The Hat Rescue|Hat took flight. / Miwl chased it. / Hat enjoyed the attention.|hat|wind|reach
The Paper Mountain|Folded a mountain. / Climbed the crease. / Summit fit in a pocket.|mountain|paper|jump
The Snail Race|Miwl: Ready? / Snail: Nearly. / Tea happened instead.|snail|teacup|sit
The Door to Nowhere|Knock knock. / Nobody there. / Surprisingly peaceful visit.|door|portal|bow
The Storm in a Jar|Caught a cloud. / Added a lid. / Invented tiny weather.|jar|lightning|hug
The Toast Platform|Jumped onto toast. / Toast shed crumbs. / Terrain became a snack.|toast|crumb|balance
The Careful Bell|Lifted the bell. / Remembered the nap. / Rang it in imagination.|bell|pillow|sleep
The Wrong Telescope|Looked for a star. / Found a sock. / Laundry has range.|telescope|sock|peek
The Acorn House|Bought no furniture. / Opened the acorn. / Excellent minimalist home.|acorn|door|sit
The Pause Debate|Miwl pressed Pause. / Nothing happened. / Exactly as requested.|pause|clock|sit
The Puddle Portrait|Miwl posed. / The water rippled. / Abstract art it is.|puddle|frame|peek
The Reassuring Rock|Miwl: Am I close? / Rock: ... / A wonderfully patient listener.|pebble|heart|listen
The Missing Stair|One stair was absent. / Miwl jumped it. / Stair remained unimpressed.|stairs|spring|jump
The Sun's Scarf|Sun looked chilly. / Miwl offered a scarf. / Scarf had concerns.|sun|scarf|reach
The Infinite Map|Unfolded the map. / Unfolded it again. / Destination: the other edge.|map|suitcase|read
The Soft Shield|Miwl chose a pillow. / The spike approached. / Diplomacy looked preferable.|pillow|spike|guard
The Crayon Forecast|Sky forecast grey. / Miwl found orange. / Local conditions improved.|crayon|cloud|draw
The Anchor Balloon|Balloon went up. / Anchor went down. / A balanced disagreement.|balloon|anchor|float
The Unlicensed Crown|Folded a crown. / Declared a kingdom. / Granted the pebble silence.|crown|pebble|bow
The Leaf's Journey|Leaf left tree. / Miwl waved goodbye. / Leaf landed on Miwl.|leaf|tree|wave
The Spare Rainbow|Rainbow broke. / Miwl applied tape. / Sky kept the repair.|rainbow|bandage|reach
The Portal Etiquette|Miwl wiped his feet. / Entered the portal. / Arrived slightly elsewhere.|portal|rug|walk
The Hourglass Holiday|Turned the hourglass. / Watched the sand. / Booked an imaginary beach.|hourglass|shell|sit
The Button Mystery|Found a button. / Pressed it once. / It remained a button.|button|magnifier|peek
The Windmill's Day|Windmill turned. / Wind stopped. / A well-earned interval.|windmill|pause|sleep
The Friendly Comet|Comet waved. / Miwl waved back. / Conversation was brief.|comet|envelope|wave
The Moss Upgrade|Floor felt hard. / Added some moss. / Still a floor, better reviews.|moss|star|sit
The Tiny Lighthouse|Lit a lantern. / Put it on a pebble. / One crumb avoided disaster.|lantern|crumb|guard
The Book's Ending|Read the last page. / Closed the book. / Sat on the sequel.|book|nest|read
The Rain Collector|Counted one drop. / Counted another. / Cloud changed to bulk delivery.|rain|basket|reach
The Invisible Bridge|Trusted the plan. / Met the puddle. / Added bridge to the plan.|bridge|puddle|jump
The Feather Trophy|Found a feather. / Put it on a stand. / Achievement: decoration.|feather|pedestal|bow
The Polite Wall|Miwl: After you. / Wall: ... / Miwl took the long way.|wall|road|walk
The Ninth Flag|Eight flags behind. / One stubborn flag ahead. / One more try. Then tea.|flag|teacup|wave
`,
postcard:`
Greetings from Biscuit Bay|The tide brings crumbs. The gulls have unusually strong opinions.|cookie|boat|sit
Wish You Were at Cloud Nine and a Half|Cloud nine was full. This one has a better reading lamp.|cloud|lantern|read
Post from the Pencil Peaks|Sharp summits, soft sketches, absolutely no sensible footwear.|pencil|mountain|stand
A Note from the Puddle Riviera|The whole coastline fits under one umbrella.|puddle|umbrella|sit
Hello from the Moon's Back Garden|Excellent night air. The watering can keeps floating away.|moon|wateringcan|float
Greetings from the Valley of Lost Socks|The local wildlife is mostly single and striped.|sock|tree|walk
Postcard from Teacup Harbour|The boats leave when the spoon stops making waves.|teacup|spoon|balance
Wish You Were on Paperboat Island|Fold along the dotted coastline. Avoid enthusiastic weather.|boat|paper|wave
A Note from the Quiet Volcano|The lava is on a very long break. The view still works.|volcano|flower|sit
Greetings from the Lantern Marsh|Every reed has a light. Nobody remembers the switch.|lantern|fern|walk
Hello from the Upside-Down Orchard|Apples fall up. Picnics require a ceiling.|tree|apple|reach
Post from the Moss Mountains|The hiking is soft. The mountains appreciate clean feet.|moss|mountain|jump
Greetings from the Clockwork Coast|The tide arrives on time and then asks what time is.|clock|shell|listen
Wish You Were in the Bubble Desert|Mirages are common. Some are available as seating.|bubble|cactus|balance
A Note from the Crayon Canyon|Every sunset is hand-coloured and slightly outside the lines.|crayon|cliff|draw
Postcard from Feather Falls|A waterfall with all the drama and none of the water.|feather|rain|float
Hello from the Origami Observatory|The telescope folds flat. Space remains inconveniently large.|telescope|paper|peek
Greetings from the Marmalade Moon|Orange everywhere. The craters have crumbs in them.|moon|toast|stand
Post from the Compass Islands|Every island claims to be north. A lively local custom.|compass|boat|walk
Wish You Were at the Velvet Void|No landmarks, wonderful acoustics, one very good rug.|portal|rug|sit
A Note from the Acorn Archipelago|Fifty tiny islands. Considerably fewer tiny sofas.|acorn|wave|balance
Greetings from the Umbrella Forest|The canopy is reliable. The roots are extremely confused.|umbrella|tree|walk
Hello from the Hourglass Dunes|New dunes arrive from above. Keep your hat on.|hourglass|hat|guard
Postcard from the Pocket Planet|You can walk around it before your tea gets cold.|planet|teacup|walk
Greetings from the Sleepy Staircase|A scenic climb with a pillow on every landing.|stairs|pillow|sleep
Wish You Were in Rainbow Repair Town|The sky has scaffolding. The colours are very apologetic.|rainbow|ladder|reach
A Note from the Snail Express Valley|The timetable is more of a short poem about patience.|snail|clock|sit
Post from the Floating Book District|Turn left at chapter three. Mind the low-flying appendix.|book|balloon|read
Hello from the Wind's Lost Property Office|Mostly hats, one scarf, and an extremely surprised leaf.|wind|hat|peek
Greetings from the Springtime Springs|Everything bounces. Even the welcome sign seems excited.|spring|sign|jump
Postcard from the Pebble Palace|Grand halls, small doors, no room for a grander pebble.|pebble|crown|bow
Wish You Were at the Comet Campsite|Pitch your tent quickly. The scenery has other appointments.|comet|tent|guard
A Note from the Button Gardens|Please do not press the flowers. It only encourages them.|button|flower|point
Hello from the Mirror Lake|The view is twice as good. Directions are less reliable.|mirror|puddle|peek
Greetings from the Kazoo Highlands|The hills are alive with a fairly specific noise.|kazoo|mountain|listen
Post from the Paper Crown Republic|Everyone gets a crown. The folding instructions are the constitution.|crown|scroll|bow
Wish You Were in the Lantern Fish Lagoon|The fish illuminate the path, then immediately change direction.|fish|lantern|wave
A Note from the Gap Between Maps|Not marked anywhere. Very easy to overlook on purpose.|map|bridge|balance
Greetings from the Moonbeam Railway|The train is a beam of light. Luggage allowance is philosophical.|moon|rail|float
Hello from the Garden of Spare Doors|Every door opens onto more garden. Refreshingly consistent.|door|sprout|walk
Postcard from the Polite Thunder Cliffs|The thunder knocks first and keeps the rumbling brief.|lightning|bell|listen
Greetings from the Toasted Horizon|The sunrise has edges. They are slightly overdone.|toast|sun|stand
Wish You Were at Pillow Point|The cliff is soft. Please still use the stairs.|pillow|cliff|sleep
A Note from the Telescope Meadows|Look closely. The flowers are looking closely back.|telescope|flower|peek
Post from the Inkdrop Isles|A scenic spill with surprisingly coherent coastlines.|ink|boat|draw
Hello from the Blanket Nebula|Stars tuck themselves in here. The night takes its time.|blanket|star|sleep
Greetings from the Crooked Bridge Country|Nothing lines up, but it gets you there eventually.|bridge|sign|balance
Wish You Were in the Rain's Reading Room|Every drop is a footnote. The roof is the main text.|rain|book|read
A Note from the Last Checkpoint|The green light is on. You can put your bag down.|beacon|suitcase|sit
Greetings from One More Island|The shore appeared just after you nearly turned back.|flag|sun|wave
`
};
export const GIFTS=Object.freeze(Object.entries(collections).flatMap(([category,rows])=>rows.trim().split('\n').map((line,index)=>{const [title,caption,prop,companion,pose]=line.split('|');return Object.freeze({id:`${category}-${String(index+1).padStart(2,'0')}`,category,title,caption,prop,companion,pose});})));
export const GIFT_BY_ID=new Map(GIFTS.map(gift=>[gift.id,gift]));
