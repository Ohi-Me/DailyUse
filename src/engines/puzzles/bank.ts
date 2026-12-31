/**
 * The hand-written half of the daily puzzles, one line for each. The other half is made in ./make.
 * Only add at the end of a list: the place in the list decides on which day a line is used.
 */
const lines = (s: string) => s.trim().split("\n");

/** clue|word. The letters are mixed up; the clue leaves one answer. */
export const SCRAMBLES = lines(`
Keeps you dry in the rain|umbrella
Hot milky drink with beans|coffee
It has 88 keys|piano
A place full of books|library
Yellow fruit you peel|banana
You sleep on it|mattress
It tells you north|compass
Bird that cannot fly but swims well|penguin
It comes after thunder and rain|rainbow
You cut paper with them|scissors
A meal in the morning|breakfast
Place where planes land|airport
It has a trunk and big ears|elephant
You blow out its candles|birthday
Frozen water hanging from a roof|icicle
You look through it to see stars|telescope
It pulls the train|engine
Insect with bright wings|butterfly
A doctor works here|hospital
You climb it to reach the roof|ladder
Orange vegetable that rabbits like|carrot
Sweet made from cocoa|chocolate
Water falling over a cliff|waterfall
A person who flies planes|pilot
It keeps food cold|fridge
You wear it on your finger|ring
It lights up the coast for ships|lighthouse
A very dry place with sand|desert
Animal with a long neck|giraffe
It counts down before lift-off|rocket
You brush your teeth with it|toothpaste
A ship that goes under water|submarine
You play it with a bow|violin
The tenth month|october
Round, red and used for ketchup|tomato
It shows you your own face|mirror
You sit on it to ride a horse|saddle
A house made of snow|igloo
Tool for hitting nails|hammer
A letter needs one to travel|stamp
Animal that carries its house|snail
You light it when the power is out|candle
You wear them to see better|glasses
A baby cat|kitten
Mountain that can erupt|volcano
A person who cuts your hair|barber
Place where you watch films|cinema
Green stone used in jewellery|emerald
The planet with the famous rings|saturn
It wakes you up|alarm
A sweet made by bees|honey
The day after Tuesday|wednesday
Spice that makes food yellow|turmeric
It carries people between floors|elevator
You use it to dry yourself|towel
A black and white bear|panda
You need it to play tennis|racket
Metal that rusts|iron
Eight-legged spinner|spider
Room where food is cooked|kitchen
Money you put aside|savings
It holds up your trousers|belt
Bread is baked in it|oven
Game with kings and pawns|chess
You write with it on a blackboard|chalk
Big cat with stripes|tiger
A person who writes news|journalist
It measures how hot you are|thermometer
Shape with three sides|triangle
Season when leaves fall|autumn
You ride it and pedal|bicycle
You put flowers in it|vase
Fruit with a crown of leaves|pineapple
A place where ships rest|harbour
Someone who bakes bread|baker
Fast spotted cat|cheetah
You post it with a picture on one side|postcard
It has sails that turn in the wind|windmill
Sea animal with eight arms|octopus
You wear it when riding a motorbike|helmet
Cover for the window|curtain
Bird that repeats your words|parrot
Drum, flute and guitar are all this|instrument
A group of players|team
The bone that protects your brain|skull
Small horse|pony
The largest ocean|pacific
You sleep in it when camping|tent
They help a fish to swim|fins
A path under the ground|tunnel
You roll it to play board games|dice
Sixty of these make an hour|minutes
The colour of a ripe aubergine|purple
A place to buy medicine|pharmacy
You sail in it|boat
Ice cream is served in one|cone
Desert animal with a hump|camel
A person who draws plans for buildings|architect
You put it on before the jam|butter
You strike it to make fire|match
Holds your clothes when you travel|suitcase
Bright flower that follows the sun|sunflower
Black bird that says caw|crow
It is full of air and floats|balloon
A hundred years|century
Red planet|mars
Where the king lives|palace
You hang your coat on it|hook
The hard part of a peach|stone
A person who grows crops|farmer
`);

/** kind|words. The vowels are taken out. */
export const VOWELS = lines(`
An animal|crocodile,kangaroo,hedgehog,squirrel,dolphin,leopard,porcupine,chameleon,buffalo,flamingo,scorpion,rhinoceros
Something to eat|sandwich,spaghetti,cucumber,coconut,mushroom,pancake,cauliflower,strawberry,cinnamon,avocado,spinach,dumpling
A country|argentina,indonesia,australia,portugal,singapore,ethiopia,cambodia,guatemala,mongolia,venezuela,denmark,sri lanka
A job|electrician,carpenter,astronaut,dentist,photographer,engineer,librarian,plumber,musician,detective,gardener,translator
A sport|basketball,badminton,gymnastics,volleyball,swimming,wrestling,table tennis,archery,marathon,skateboarding,cricket,fencing
In the house|cupboard,television,bookshelf,dishwasher,staircase,wardrobe,microwave,vacuum cleaner,doorbell,chandelier,pillowcase,lampshade
In nature|avalanche,hurricane,glacier,waterfall,earthquake,rainforest,lightning,mountain,peninsula,snowflake,whirlpool,horizon
At school|geography,calculator,notebook,sharpener,homework,laboratory,mathematics,classroom,dictionary,headmaster,playground,timetable
In space|asteroid,constellation,satellite,telescope,moonlight,jupiter,galaxy,supernova,gravity,meteorite,black hole,mercury
`).flatMap((l) => {
  const [kind, words] = l.split("|");
  return words.split(",").map((w) => `${kind}|${w}`);
});

/** riddle|answer|three wrong ones. */
export const RIDDLES = lines(`
I have hands but cannot clap.|A clock|A tree|A river|A monkey
The more you take, the more you leave behind.|Footsteps|Photos|Coins|Breaths
I get wetter the more I dry.|A towel|The sun|A desert|An umbrella
I have a neck but no head.|A bottle|A snake|A coin|A hat
I have keys but open no doors.|A piano|A guard|A map|A window
I go up but never come down.|Your age|A lift|A balloon|A kite
I have cities, rivers and roads, but no people.|A map|A desert|The moon|A train
I am full of holes but still hold water.|A sponge|A net|A bucket|A sieve
What has one eye but cannot see?|A needle|A pirate|A bat|A goldfish
You can catch me but never throw me.|A cold|A ball|A fish|A bus
I follow you all day and vanish in the dark.|Your shadow|Your dog|Your phone|Your name
What has teeth but cannot bite?|A comb|A shark|A baby|A puppy
I am light as a feather, yet nobody can hold me for ten minutes.|Your breath|A bubble|A leaf|A secret
What can travel the world while staying in a corner?|A stamp|A globe|A spider|A pilot
What belongs to you but others use it more?|Your name|Your shoes|Your phone|Your chair
What breaks when you say its name?|Silence|Glass|A promise|An echo
I have a bed but never sleep, and a mouth but never eat.|A river|A cave|A volcano|A hotel
What has many rings but no fingers?|A tree|A jeweller|A boxer|A bell
What runs around a garden without moving?|A fence|A dog|A hose|A path
The more there is of me, the less you see.|Darkness|Water|Light|Snow
I speak every language but never went to school.|An echo|A parrot|A radio host|A book
What has a head and a tail but no body?|A coin|A snake|A comet|A mouse
I am taken from a mine and shut in wood, and nearly everyone uses me.|Pencil lead|Gold|A diamond|Coal
What gets bigger the more you take away from it?|A hole|A cake|A debt|A crowd
What must be broken before you can use it?|An egg|A cup|A window|A pen
What has legs but does not walk?|A table|A crab|A chicken|A centipede
I am tall when I am young and short when I am old.|A candle|A tree|A person|A tower
What has words but never speaks?|A book|A teacher|A parrot|A singer
What has a thumb and four fingers but is not alive?|A glove|A robot's foot|A sock|A fork
What goes through towns and over hills but never moves?|A road|A bus|The wind|A bird
What can fill a room but takes up no space?|Light|A sofa|Water|A crowd
What do you throw out when you want to use it and take in when you do not?|An anchor|Rubbish|A fishing rod|A ball
What has an ear but cannot hear?|A stalk of corn|A rabbit|A radio|A bat
What is always coming but never arrives?|Tomorrow|A train|Winter|The post
What kind of room has no doors or windows?|A mushroom|A bathroom|A classroom|A waiting room
What can you keep after giving it to someone?|Your word|Your lunch|Your seat|Your coat
What goes up when the rain comes down?|An umbrella|The temperature|A kite|The sun
What has four wheels and flies?|A rubbish truck|An aeroplane|A skateboard|A drone
Which word becomes shorter when you add two letters to it?|Short|Long|Small|Tiny
What starts with T, ends with T and has T in it?|A teapot|A table|A boat|A hat
What has a bottom at the top?|Your legs|A hill|A bucket|A sock
What can you hold in your right hand but never in your left?|Your left hand|A spoon|Water|Your hat
If you have me, you want to share me. If you share me, you have not got me.|A secret|A cake|A joke|A cold
What is black when clean and white when dirty?|A blackboard|A shirt|Snow|A zebra
What has thirteen hearts but no other organs?|A pack of cards|An octopus|A hospital|A love letter
What is so fragile that a whisper can wake it?|A light sleeper|A stone|A drum|A statue
What has a spine but no bones?|A book|A fish|A cat|A chair with wheels
I shave every day, but my beard stays the same.|A barber|A baby|A king|A goat
What five-letter word sounds the same when you take away four letters?|Queue|Table|Green|Sound
What comes once in a minute, twice in a moment, and never in a thousand years?|The letter M|A second|A blink|The letter T
What is at the end of a rainbow?|The letter W|A pot of gold|The rain|The letter R
Two fathers and two sons share three apples equally, with one apple each. How?|They are three people|One apple was cut|One was not hungry|They bought one more
What can run but never walks?|Water|A horse|A child|A soldier
What has a face and two hands but no legs?|A watch|A doll|A mirror|A moon
You see me once in June, twice in November, and never in May.|The letter E|Rain|A full moon|A holiday
What invention lets you look right through a wall?|A window|A lamp|A mirror|A camera
What do you buy to eat but never eat?|A plate|An apple|A cake|Rice
What tastes better than it smells?|Your tongue|A flower|A lemon|Soap
What grows only when it is fed and dies when it drinks?|Fire|A plant|A cow|A river
What can clap without any hands?|Thunder|A fish|A crowd|A pianist
What is cut on a table but never eaten?|A pack of cards|A cake|Bread|A pizza
What loses its head in the morning and gets it back at night?|A pillow|A flower|A nail|A match
What has a heart that does not beat?|An artichoke|A runner|A whale|A bird
What building has the most stories?|A library|A skyscraper|A castle|A hotel
What is easy to get into but hard to get out of?|Trouble|A bath|A car|A boat
Which month has 28 days?|All of them|February|June|None of them
What has branches but no fruit, trunk or leaves?|A bank|A bush|A vine|A forest
What gets sharper the more you use it?|Your mind|A pencil|A knife|A pair of scissors
What can you serve but never eat?|A tennis ball|Soup|Pudding|Tea
What is yours, yet you cannot see it without a mirror?|Your face|Your hands|Your feet|Your shoes
What wears a cap but has no head?|A bottle|A policeman|A king|A nurse
What jumps when it walks and sits when it stands?|A kangaroo|A horse|A duck|A fly
What has pages that turn but is not a book?|A calendar|A river|A wheel|A key
What stands on one leg with its heart in its head?|A cabbage|A flamingo|A soldier|A lamp post
What gets served, passed and set, but is not food?|A volleyball|A letter|A crown|A bill
I am an odd number. Take away one letter and I become even.|Seven|Three|Eleven|Nine
What has a tongue but cannot taste?|A shoe|A frog|A cook|A cow
What do you find in the middle of nowhere?|The letter H|A lost sheep|Nothing at all|A desert
What asks no questions but gets answered all the time?|A phone|A teacher|A judge|A baby
What can be cracked, made, told and played?|A joke|An egg|A song|A game
What has no beginning, no end and nothing in the middle?|A ring|A road|A story|A box
Which side of a cat has the most fur?|The outside|The left side|The right side|The top
What five things can you hold without touching them?|Your breath, a talk, a party, a grudge, an opinion|Five coins|Five fingers|A cup, a pen, a book, a bag, a key
What is full all day and empty at night?|A pair of shoes|The moon|A bed|A street lamp
What starts with P, ends with E and has thousands of letters?|A post office|A page|A phone|A purse
What kind of coat is best put on wet?|A coat of paint|A raincoat|A fur coat|A winter coat
How many times can you take 5 away from 25?|Once, then it is 20|Five times|Four times|Never
What has a ring but no finger?|A telephone|A bride|A hand|A glove
What do you break by not doing anything at all?|A promise|A plate|A window|A record
I am not alive but I grow; I have no lungs but I need air.|Fire|A stone|A robot|A cloud
What can point in every direction but never reaches anywhere?|A compass|A road|A bird|A river
What is lighter than what it is made of, and floats on it?|Ice|A brick|Sand|Steel
`);

/** three that belong together, then the odd one|why. */
export const ODD_ONES = lines(`
Violin,Guitar,Cello,Trumpet|A trumpet is blown. The others have strings.
Shark,Tuna,Salmon,Dolphin|A dolphin is a mammal. The others are fish.
Mercury,Venus,Mars,Moon|The Moon goes around the Earth. The others are planets.
Triangle,Square,Hexagon,Circle|A circle has no straight sides.
Eagle,Sparrow,Owl,Bat|A bat is a mammal. The others are birds.
Carrot,Potato,Radish,Spinach|You eat the leaves of spinach. The others grow under the ground.
Paris,Madrid,Rome,Sydney|Sydney is not a capital city.
2,3,5,9|9 can be divided by 3. The others are prime.
16,25,36,40|40 is not a square number.
Copper,Silver,Iron,Plastic|Plastic is not a metal.
Kilometre,Metre,Mile,Kilogram|A kilogram measures mass. The others measure length.
Chess,Draughts,Ludo,Football|Football is not a board game.
Spider,Scorpion,Tick,Ant|An ant is an insect with six legs. The others have eight.
Lion,Tiger,Leopard,Wolf|A wolf belongs to the dog family. The others are cats.
Nile,Amazon,Ganges,Sahara|The Sahara is a desert. The others are rivers.
Monday,Friday,Sunday,January|January is a month.
Oxygen,Nitrogen,Hydrogen,Gold|Gold is solid at room temperature. The others are gases.
Apple,Pear,Cherry,Onion|An onion is not a fruit.
Eyes,Ears,Nose,Knee|A knee is not a sense organ.
Python,Java,Ruby,Excel|Excel is a spreadsheet. The others are programming languages.
Euro,Yen,Rupee,Litre|A litre is not money.
Rose,Tulip,Lily,Pine|Pine is a tree without showy flowers.
Boat,Ship,Canoe,Train|A train travels on land.
Noun,Verb,Adjective,Alphabet|An alphabet is not a kind of word.
Asia,Africa,Europe,India|India is a country. The others are continents.
Tennis,Badminton,Squash,Basketball|Basketball has no racket.
Butter,Cheese,Yoghurt,Jam|Jam is not made from milk.
Heart,Liver,Lung,Elbow|An elbow is a joint, not an organ.
Everest,Kilimanjaro,Fuji,Pacific|The Pacific is an ocean. The others are mountains.
Hammer,Saw,Drill,Pillow|A pillow is not a tool.
Wheat,Rice,Maize,Mango|A mango is not a grain.
Frog,Toad,Newt,Lizard|A lizard is a reptile. The others are amphibians.
Ruby,Emerald,Sapphire,Brick|A brick is not a gemstone.
Piano,Organ,Accordion,Drum|A drum has no keyboard.
Leonardo da Vinci,Pablo Picasso,Vincent van Gogh,Isaac Newton|Isaac Newton was a scientist. The others were painters.
Red,Blue,Yellow,Loud|Loud is not a colour.
Sun,Sirius,Betelgeuse,Jupiter|Jupiter is a planet. The others are stars.
Hexagon,Pentagon,Octagon,Cube|A cube is solid. The others are flat shapes.
12,18,24,31|31 is odd. The others are even.
Snow,Rain,Hail,Lava|Lava does not fall from clouds.
Judge,Lawyer,Jury,Pilot|A pilot does not work in a court.
Bicycle,Scooter,Motorbike,Car|A car has four wheels.
Gold,Silver,Bronze,Marble|Marble is a stone. The others are used for medals.
Whale,Bat,Horse,Crocodile|A crocodile is a reptile. The others are mammals.
Second,Minute,Hour,Metre|A metre measures length. The others measure time.
Lemon,Lime,Orange,Banana|A banana is not a citrus fruit.
Pen,Pencil,Crayon,Eraser|An eraser removes marks. The others make them.
Ear,Eye,Hand,Nose|You have two of each of the others.
Tokyo,Osaka,Kyoto,Seoul|Seoul is in South Korea. The others are in Japan.
Salsa,Tango,Waltz,Opera|Opera is sung. The others are dances.
Cricket,Hockey,Baseball,Swimming|Swimming uses no bat or stick.
7,14,21,30|30 cannot be divided by 7.
Kidney,Lung,Eye,Heart|You have one heart. The others come in pairs.
Diamond,Graphite,Coal,Salt|Salt has no carbon. The others are mostly carbon.
Submarine,Diver,Fish,Kite|A kite is found in the air.
Penguin,Ostrich,Emu,Parrot|A parrot can fly.
Peanut,Lentil,Chickpea,Cashew|A cashew grows on a tree. The others are legumes from pods.
Sonnet,Haiku,Limerick,Novel|A novel is not a poem.
Keyboard,Mouse,Microphone,Monitor|A monitor shows things. The others send things in.
Sari,Kimono,Kilt,Sushi|Sushi is food. The others are clothes.
Tea,Coffee,Juice,Bread|You cannot drink bread.
January,March,May,April|April has 30 days. The others have 31.
Bee,Butterfly,Moth,Snail|A snail has no wings.
Newton,Joule,Watt,Shakespeare|Shakespeare was a writer. The others are units.
Himalayas,Alps,Andes,Thames|The Thames is a river. The others are mountain ranges.
Sofa,Chair,Stool,Lamp|You do not sit on a lamp.
Cup,Mug,Glass,Fork|You do not drink from a fork.
1/2,2/4,3/6,2/3|The others are all equal to a half.
Shirt,Jacket,Coat,Sandal|A sandal goes on your foot.
Cow,Goat,Sheep,Lion|A lion eats meat. The others eat grass.
Volcano,Earthquake,Tsunami,Rainbow|A rainbow does no harm.
North,South,East,Middle|Middle is not a direction on a compass.
Astronomy,Biology,Chemistry,Poetry|Poetry is not a science.
Cairo,Nairobi,Lagos,Lima|Lima is in South America. The others are in Africa.
Honey,Sugar,Syrup,Vinegar|Vinegar is sour.
8,27,64,100|100 is not a cube number.
Tadpole,Caterpillar,Kitten,Oak|Oak is a grown tree. The others are young animals.
Whisper,Shout,Murmur,Stare|You stare with your eyes. The others are made with your voice.
Brother,Uncle,Nephew,Aunt|An aunt is a woman. The others are men.
Atlantic,Indian,Arctic,Caspian|The Caspian is an inland sea. The others are oceans.
Brass,Bronze,Steel,Copper|Copper is an element. The others are mixtures of metals.
Hydrogen,Helium,Oxygen,Water|Water is a compound. The others are elements.
Lens,Mirror,Prism,Magnet|A magnet does not bend or bounce light.
Cactus,Aloe,Agave,Water lily|A water lily lives in water. The others store it in dry places.
Tent,Igloo,House,Bridge|You do not live in a bridge.
Mozart,Beethoven,Bach,Einstein|Einstein is known for physics. The others were composers.
Kangaroo,Koala,Wombat,Rabbit|A rabbit has no pouch.
Decade,Century,Millennium,Kilometre|A kilometre measures length. The others measure years.
Teacher,Student,Principal,Butcher|A butcher does not work in a school.
Tyre,Ring,Bangle,Box|A box is not round with a hole.
Sock,Shoe,Boot,Glove|A glove goes on your hand. The others go on your feet.
Mango,Papaya,Guava,Walnut|A walnut is a nut. The others are soft fruits.
`);

/** three words|the word that goes with all of them, before or after. */
export const LINKS = lines(`
sun, moon, candle|light
foot, basket, snow|ball
rain, over, trench|coat
book, ear, silk|worm
news, wall, sand|paper
tooth, hair, paint|brush
class, bath, bed|room
butter, dragon, house|fly
note, cook, story|book
air, sea, pass|port
birth, week, holi|day
door, church, blue|bell
black, white, surf|board
arm, wheel, high|chair
fire, police, ware|house
post, business, credit|card
finger, blue, foot|print
super, flea, stock|market
bed, lunch, tea|time
key, pot, black|hole
rail, cross, high|road
sun, stained, hour|glass
dragon, grape, jack|fruit
pop, uni, sweet|corn
honey, full, blue|moon
sail, steam, house|boat
star, jelly, gold|fish
tea, flower, coffee|pot
hand, shoulder, school|bag
thunder, brain, snow|storm
rain, cross, long|bow
wind, saw, flour|mill
clock, frame, guess|work
pine, big, crab|apple
drive, run, stair|way
dead, head, neck|line
egg, sea, nut|shell
stone, brick, fire|wall
tennis, law, basketball|court
swimming, car, rock|pool
soft, hard, kitchen|ware
traffic, day, flash|light
tele, micro, head|phone
table, dessert, tea|spoon
motor, bi, water|cycle
hot, corn, sheep|dog
chess, clip, key|board
lap, desk, roof|top
bus, full, short|stop
heart, day, tea|break
passenger, express, freight|train
tooth, stomach, head|ache
space, friend, air|ship
wrist, stop, night|watch
snow, police, milk|man
sauce, frying, bed|pan
camp, bon, forest|fire
wild, sun, cauli|flower
ginger, short, corn|bread
hair, child, health|care
sheep, seal, banana|skin
goal, house, time|keeper
finger, thumb, toe|nail
down, snow, water|fall
home, team, paper|work
lady, black, mocking|bird
lip, walking, match|stick
hall, one, sub|way
book, land, bench|mark
race, sound, rail|track
cross, pass, key|word
ice, whipped, sun|cream
cheese, cup, wedding|cake
car, ball, national|park
polar, teddy, grizzly|bear
apple, birthday, family|tree
jigsaw, crossword, word|puzzle
chewing, bubble, wine|gum
green, power, pot|plant
safety, hair, drawing|pin
race, sports, police|car
wedding, ear, key|ring
olive, cooking, engine|oil
table, sea, rock|salt
piggy, river, blood|bank
alarm, cuckoo, grandfather|clock
swim, track, law|suit
day, pipe, bad|dream
ice, roller, figure|skate
zebra, level, border|crossing
`);

/** country|capital, by part of the world so that wrong answers are near ones. Countries with a disputed or shared capital are left out. */
export const CAPITALS = lines(`
Asia:India|New Delhi,Nepal|Kathmandu,Bhutan|Thimphu,Bangladesh|Dhaka,Pakistan|Islamabad,Japan|Tokyo,China|Beijing,Mongolia|Ulaanbaatar,Thailand|Bangkok,Vietnam|Hanoi,Cambodia|Phnom Penh,Laos|Vientiane,Philippines|Manila,Iran|Tehran,Iraq|Baghdad,Turkey|Ankara,Jordan|Amman,Qatar|Doha,Oman|Muscat,South Korea|Seoul
Europe:France|Paris,Spain|Madrid,Portugal|Lisbon,Italy|Rome,Greece|Athens,Germany|Berlin,Poland|Warsaw,Austria|Vienna,Hungary|Budapest,Czechia|Prague,Norway|Oslo,Sweden|Stockholm,Finland|Helsinki,Denmark|Copenhagen,Ireland|Dublin,Iceland|Reykjavik,Belgium|Brussels,Switzerland|Bern,Romania|Bucharest,Bulgaria|Sofia
Africa:Egypt|Cairo,Kenya|Nairobi,Ethiopia|Addis Ababa,Ghana|Accra,Nigeria|Abuja,Senegal|Dakar,Morocco|Rabat,Tunisia|Tunis,Uganda|Kampala,Rwanda|Kigali,Zambia|Lusaka,Zimbabwe|Harare,Angola|Luanda,Mali|Bamako,Namibia|Windhoek,Madagascar|Antananarivo
Americas:Canada|Ottawa,Mexico|Mexico City,Cuba|Havana,Jamaica|Kingston,Brazil|Brasilia,Argentina|Buenos Aires,Peru|Lima,Colombia|Bogota,Venezuela|Caracas,Uruguay|Montevideo,Paraguay|Asuncion,Ecuador|Quito,Costa Rica|San Jose,United States|Washington DC
`).map((l) => l.slice(l.indexOf(":") + 1).split(",").map((p) => p.split("|") as [string, string]));
