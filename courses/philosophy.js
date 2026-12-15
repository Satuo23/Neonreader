'use strict';

const philosophyCourse = {
  "id": "philosophy",
  "name": {
    "en": "Philosophy",
    "tr": "Felsefe"
  },
  "icon": "scale",
  "levels": [
    1,
    1,
    1,
    2,
    2,
    3,
    3,
    4,
    4,
    4,
    5,
    5
  ],
  "en": [
    {
      "title": "The warm cup",
      "body": "At six, Mina let herself into the bakery. Her father’s blue cup stood on the table. It was warm. “Dad has been here,” she wrote on a note for her brother. She called out and looked in every room. The bakery was empty. Then Mina saw a patch of sunlight on the table. She took a cold cup from the shelf and put it beside the blue one. Soon both cups were warm. Her father might still have come in early. Mina changed the note she had left for her brother. It now said, “I found Dad’s cup on the table.”",
      "skills": "DI",
      "quiz": [
        [
          "What did Mina put beside the blue cup?",
          "A cold cup",
          "A folded note",
          "A slice of bread"
        ],
        [
          "Why did Mina change her note?",
          "The sun could also have warmed the cup",
          "Her brother had already read it",
          "Her father came back"
        ]
      ],
      "notes": [
        "Mina took a second cup from the shelf to see how it felt after a while.",
        "The second cup grew warm in the sunlight, giving Mina another way to explain what she felt."
      ],
      "prompts": [
        "What did Mina notice when she touched the blue cup?",
        "Why did a patch of sunlight matter to Mina’s search?",
        "Could Mina’s father have visited the bakery even if the sun warmed the cup?",
        "How would you check whether someone had just used the kitchen?",
        "Would a wet spoon beside the blue cup settle the question of who had been there?"
      ],
      "objective": "Separate an observation from a guess"
    },
    {
      "title": "A red scarf in the crowd",
      "body": "From the top row of the stand, I spotted a red scarf. My sister wore one just like it. I waved. A hand went up. “There she is,” I told my friend. “Can you see her face?” he asked. I shook my head. At half time a hundred people stood up to stretch. Nearly all of them wore the same red scarf. A woman at the gate was giving them away. I looked back at the hand that had waved. The person below was still waving, this time at a man behind me.",
      "skills": "IM",
      "quiz": [
        [
          "What makes the scarf a poor clue about the sister?",
          "Many fans have one",
          "The seats are too far from the gate",
          "The wind has blown it away"
        ],
        [
          "Which lesson fits the story in the stand?",
          "A clue helps more when it rules out other people",
          "A friendly wave matters more than a face",
          "Bright colours are easiest to spot"
        ]
      ],
      "notes": [
        "A scarf that many people wear gives little help in picking out one person.",
        "The scarf is easy to see, yet it fits almost everyone in the crowd."
      ],
      "prompts": [
        "What was the woman at the gate handing out?",
        "Why did the scarf seem like a strong clue at first?",
        "Who might have been the real target of the first wave?",
        "What detail would help you find a friend in a crowd wearing the same colours?",
        "Would two common clues together ever be enough to identify the sister?"
      ],
      "objective": "Judge a claim using the available clues"
    },
    {
      "title": "Who knows the bay?",
      "body": "Our class wanted to draw a map of the bay. We asked the oldest sailor in town where to find the deep water. She drew a line between two rocks. Then we asked where the ducks went at night. She laughed. “I’m home by four. Ask the boy who locks the park.” The boy showed us a small pool behind the trees. He saw the ducks there every evening. On our map we wrote two names. Beside each name we wrote what that person had seen and when.",
      "skills": "MD",
      "quiz": [
        [
          "Why does the map name two people?",
          "Each has seen a different part of life in the bay",
          "The two disagree about the water",
          "Both can draw well"
        ],
        [
          "When does the boy see the ducks at the pool?",
          "Every evening",
          "On school mornings",
          "After lunch each day"
        ]
      ],
      "notes": [
        "The sailor knows the deep channel and the boy sees where the ducks gather in the evening.",
        "His evening duty in the park brings him past the pool when the ducks gather."
      ],
      "prompts": [
        "What did the sailor mark between the rocks?",
        "Why did the sailor direct the class to the boy?",
        "What does the sailor’s reply suggest about her judgement?",
        "Who would you ask about noise near a school after dark, and why?",
        "What could make the boy’s evening observations unreliable in winter?"
      ],
      "objective": "Match a question to someone’s experience"
    },
    {
      "title": "The brass token",
      "body": "The pool at the old hotel opened to the public on Sundays. A notice outside said, “A brass token is required for entry.” Yusuf spent his last coin on a token at the corner shop. At the pool the attendant pointed to a second sign. All children under twelve needed an adult with them. Yusuf was eleven. He sat on the step and read the first notice again. Nobody inside had entered without a token. The sign was true. But the shopkeeper had promised that buying a token would get him in. Yusuf walked back to ask for his coin.",
      "skills": "VI",
      "quiz": [
        [
          "What does “required” mean on the notice?",
          "Needed to enter",
          "Given out at the door",
          "Available on request"
        ],
        [
          "How could the notice be true while the shopkeeper was wrong?",
          "There was another condition for children",
          "The pool had closed for the entire summer",
          "The token worked only on weekdays"
        ]
      ],
      "notes": [
        "A person without a token cannot enter the pool.",
        "Yusuf met the rule on the first notice but still needed an adult with him."
      ],
      "prompts": [
        "Which two conditions did Yusuf have to meet?",
        "How did the shopkeeper’s promise go beyond the first notice?",
        "What could Yusuf infer about an adult he saw inside the pool?",
        "How would you rewrite the notice so a child could plan a visit?",
        "Could a notice be perfectly true and still mislead most visitors?"
      ],
      "objective": "Distinguish a requirement from a guarantee"
    },
    {
      "title": "The empty seat",
      "body": "Halfway through a play, a man pointed to the seat beside Rana. “Is this seat free?” Rana glanced down. Her friend had left to get some water and taken her bag along. “Yes,” Rana said, thinking the man wanted a place to put his heavy coat for a minute. He sat down. When her friend returned, the man protested that Rana had offered him the seat. Rana insisted that she had told the truth. The usher brought a spare chair and put two questions to them. Was anyone sitting there when the man arrived? Was anyone entitled to return? Both of them answered no to the first question and yes to the second.",
      "skills": "MD",
      "quiz": [
        [
          "What did the usher uncover?",
          "Two meanings of “free”",
          "A dispute about the ticket price",
          "A second booking for the same seat"
        ],
        [
          "What did Rana expect the man to do?",
          "Leave his coat there briefly",
          "Move the chair into the aisle",
          "Hold the bag for her friend"
        ]
      ],
      "notes": [
        "An empty seat can still belong to someone who plans to return.",
        "Rana imagined a temporary place for his coat when he asked about the seat."
      ],
      "prompts": [
        "What did Rana’s friend take when she left?",
        "How do the usher’s two questions clarify the word “free”?",
        "Why might the man have felt he had been offered a seat?",
        "How would you ask for a place to sit without repeating the misunderstanding?",
        "Once both meanings are clear, what remains to decide about the man’s complaint?"
      ],
      "objective": "Find the ambiguity behind a disagreement"
    },
    {
      "title": "The baker’s exception",
      "body": "At a meeting of the night market, the chair suggested a simple principle. Anyone who left a stall before closing should lose the right to trade there the following week. He hoped to stop sellers from packing up as soon as the evening crowd began to thin. The baker asked everyone to imagine a neighbour leaving early to guide a lost child home. Several sellers wanted to spare that neighbour the penalty. The chair agreed, then looked for other exceptions. Suddenly he had a page full of them. An apprentice proposed a different starting point. What exactly did the traders owe the people who came late? The group began discussing how one seller might arrange cover for another.",
      "skills": "IV",
      "quiz": [
        [
          "Why did the baker mention a lost child?",
          "To challenge the rule’s reach",
          "To explain the falling number of customers",
          "To set the price for an extra shift"
        ],
        [
          "What does “arrange cover” mean at the market?",
          "Find a substitute",
          "Protect the goods from rain",
          "Agree to hide the reason for leaving"
        ]
      ],
      "notes": [
        "A departure most people would excuse puts pressure on a rule covering every early exit.",
        "Someone else could look after a stall during the seller’s absence."
      ],
      "prompts": [
        "What penalty did the chair initially propose?",
        "How does the lost child test the proposed principle?",
        "Why might a long list of exceptions trouble the chair?",
        "What rule would protect late shoppers if a seller needed to leave?",
        "Would one persuasive exception justify dropping every limit on early departures?"
      ],
      "objective": "Test a general rule with a counterexample"
    },
    {
      "title": "The unclaimed correction",
      "body": "A festival programme gave the costume prize to a designer named Ela. Her assistant, Nuri, had drawn the winning design while Ela was away. The committee had confused the name on the envelope with the name on the sketch. Ela discovered the mistake when she opened her copy of the programme. She had never claimed the prize, and the committee had received the original sketch with Nuri’s signature in plain sight. She could have left matters there. Instead she asked the printer how much time remained before the full run. Fifteen minutes, he said. Ela reached for the telephone. At what point would the mistake in the programme become partly hers? One answer looks to the moment she acquired both the knowledge and a practical chance to act.",
      "skills": "MI",
      "quiz": [
        [
          "Which issue does Ela face after seeing the programme?",
          "Responsibility for leaving an error in place",
          "Ownership of a design produced at work",
          "Payment for a late printing change"
        ],
        [
          "Which detail most strengthens the case that Ela could help?",
          "Printing could still be changed",
          "Nuri was employed as an assistant",
          "The committee had seen the envelope"
        ]
      ],
      "notes": [
        "The story asks when someone who discovers an error shares responsibility for its continuation.",
        "The printer’s reply gives Ela a brief opportunity to intervene before all copies are produced."
      ],
      "prompts": [
        "Whose name appeared on the winning sketch?",
        "How did the envelope contribute to the committee’s mistake?",
        "Why might the printer’s answer matter to Ela’s responsibility?",
        "What would you do if a colleague’s work appeared under your name in a public report?",
        "Would Ela owe Nuri anything if she learnt of the mistake after the festival?"
      ],
      "objective": "Examine responsibility for remaining silent"
    },
    {
      "title": "The windows facing west",
      "body": "Two students share the evening shift at a music school. Each must shut a window before leaving. Both hear the same forecast of heavy rain. Both hurry out to catch the last bus, leaving identical windows open in rooms with stacks of handwritten music on the sills. A gust drives the rain through the western window. A hundred pages turn to pulp. In the other room the pages stay dry. The director gives each student the same warning and asks the student in charge of the western room to help copy out the damaged scores from an old recording. One of the students objects that the wind has decided his punishment. The director replies that she settled the question of punishment when she gave the warnings. They still have a concert on Friday.",
      "skills": "MI",
      "quiz": [
        [
          "Which distinction underlies the director’s decision?",
          "Equal blame can leave different repairs to make",
          "A warning should always reflect the cost of repairs",
          "Greater damage reveals greater carelessness"
        ],
        [
          "What does the student’s objection suggest?",
          "He sees the copying as an additional penalty",
          "He mistrusts the forecast",
          "He doubts that the school needs the music by Friday"
        ]
      ],
      "notes": [
        "The warnings address the identical choices while the copying addresses the actual damage.",
        "He describes the extra work as punishment determined by the wind."
      ],
      "prompts": [
        "What made the sheets in the western room unusable?",
        "Which facts about the students’ choices are the same?",
        "Why does the timing of the concert matter to the director?",
        "How would you divide the copying if both students had another shift?",
        "Should chance affect what a careless person owes even when it leaves blame unchanged?"
      ],
      "objective": "Separate blame for a choice from duties of repair"
    },
    {
      "title": "The price of quiet",
      "body": "A town turns its main square into a pedestrian garden. The first summer brings outdoor chess, children chasing bubbles and a remarkable fall in the average noise level across the neighbourhood. Yet every delivery van now passes through a narrow lane behind the square. In the houses along that lane, breakfast cups rattle on their hooks from six each morning. At the autumn review a councillor calls the experiment a success. Even allowing for the extra traffic in the lane, the town is quieter overall. A resident asks for the figures to be displayed street by street. She has no quarrel with the arithmetic. She wants the councillor to defend the distribution of the gains and losses. For the first time that evening someone asks whether the vans could enter the square for an hour before the chess players arrive.",
      "skills": "VI",
      "quiz": [
        [
          "What does “distribution” concern in the resident’s request?",
          "How the benefits and burdens fall on different streets",
          "When vans arrive each day",
          "How officials measure changes in noise levels"
        ],
        [
          "What would a street map add to the average?",
          "It could identify the homes bearing the extra noise",
          "It could predict the volume of next summer’s deliveries",
          "It could reveal the quietest hour"
        ]
      ],
      "notes": [
        "The resident wants to see which streets gained quiet and which lost it.",
        "The overall average hides the concentration of traffic on a single lane."
      ],
      "prompts": [
        "Where do the delivery vans travel after the garden opens?",
        "How can the figures support both the councillor and the resident?",
        "Why might the resident accept the arithmetic and still object?",
        "How could a school test whether a quieter courtyard made a nearby classroom louder?",
        "When, if ever, may a majority trade a neighbour’s quiet mornings for a shared garden?"
      ],
      "objective": "Identify who bears the cost of a shared benefit"
    },
    {
      "title": "The second invitation",
      "body": "When Derya agrees to model for a pottery class, the invitation describes eight students studying the shape of hands. Her fingers have grown crooked from years of knotting fishing nets. She enjoys watching the students work out how to balance a thumb against the side of a cup. At the final session the tutor announces that a department store wants to display the finished pieces beneath a sign advertising a new hand cream. The students own their sculptures, he says, and every one of them has agreed. Derya turns her favourite cup over. Her initials are pressed into the clay. Even if the students rubbed them away, she explains, she would still want a say in what her hands appeared to recommend. The tutor takes a fresh sheet of paper and begins to write a second invitation.",
      "skills": "DI",
      "quiz": [
        [
          "What did the first invitation describe?",
          "A class studying the shape of hands",
          "A public show of cups",
          "A class making pieces for a department store window"
        ],
        [
          "Why would removing the initials leave Derya’s concern unresolved?",
          "She wants to decide what her image helps sell",
          "She wants credit for the design",
          "She hopes to choose the best pieces for display"
        ]
      ],
      "notes": [
        "The tutor invited Derya to sit for eight students learning about hands.",
        "Her objection concerns a new commercial use even if her name disappears."
      ],
      "prompts": [
        "How many students expected Derya to sit for them?",
        "What changed between the first invitation and the second?",
        "Why might Derya enjoy the class and still dislike the window display?",
        "What would you ask before using a friend’s drawing from a private lesson in an advert?",
        "How much say should a model retain once an artist has finished a piece?"
      ],
      "objective": "Recognise when a change of purpose requires fresh permission"
    },
    {
      "title": "Three judges and a kite",
      "body": "A kite earns a place in the exhibition if it passes two tests. It must fly unaided for a minute and use only reclaimed materials. Three judges inspect a blue kite. Ada believes it passes both tests. Ben accepts the flight but suspects that the string is new. Cem recognises the string from an old parcel but thinks the launch crew held on too long. The clerk counts two votes for a successful flight and two for reclaimed materials. She writes the kite into the catalogue. Then the chair asks each judge whether the kite qualifies. Only Ada raises a hand. Every judge has applied the same rule consistently. The catalogue goes to press at noon, leaving the panel an hour to decide which of its two perfectly accurate counts should settle the matter.",
      "skills": "IM",
      "quiz": [
        [
          "Why does only Ada raise a hand?",
          "Each other judge doubts one of the two requirements",
          "The others disagree about the exhibition rules",
          "Only she saw the flight and inspected the string in person"
        ],
        [
          "What issue must the panel resolve?",
          "Whether to count votes on each test or on the final decision",
          "Whether to replace one of the judges",
          "Whether old string counts as reclaimed material"
        ]
      ],
      "notes": [
        "Ben doubts the string and Cem doubts the flight, so each rejects the kite.",
        "The two ways of combining the same judges’ views produce opposite verdicts."
      ],
      "prompts": [
        "Which test does Cem believe the kite passes?",
        "How does the clerk get two favourable votes on each test?",
        "Why would checking the arithmetic fail to settle the dispute?",
        "How could you set a voting rule for a film prize with two requirements?",
        "Which voting method would you choose if the judges had different areas of expertise, and why?"
      ],
      "objective": "Compare voting on reasons with voting on conclusions"
    },
    {
      "title": "A voice for the crossing",
      "body": "At half past two, my grandmother told me to mind the gap between the boat and the landing. She had been dead for nine years. I was sitting on a folding chair in the old ferry office, a pair of headphones clamped to my ears, and for a moment I lifted my feet clear of the floor.\n\nSomeone had written FIRST CROSSING on the reel in green pencil. I knew the hand. Every jar in our kitchen had once carried a label like that. Even the sugar, which nobody in the house could possibly have mistaken for anything else.\n\nThe town had built a footbridge where the ferry used to run. On Saturday the mayor would open a little museum in the waiting room. Visitors would turn a brass handle and hear the sounds of a crossing. A chain dragged over wood. A bicycle bell rang twice. Then came my grandmother’s warning, so close that you could almost feel her breath on your cheek.\n\nI had spent six months collecting those sounds. By six that evening I owed the carpenter a final recording to seal inside the box. There was one small job left. My aunt had come to approve the spelling of the family name on the wall.\n\nShe listened with her eyes shut. When the bicycle bell rang she smiled. When the voice came she took the headphones off.\n\n“Where did you get that?”\n\nI showed her the reel. She turned it over, looking for something on the back. “Did you find the letter?”\n\nThere had been a letter. I had filed it under equipment because the first page was a request for three batteries and a length of cable. On the second page my grandmother explained why she wanted to borrow a recorder. Her youngest brother had gone inland to work in a mill. He missed the water. She meant to send him a morning on the ferry for his birthday.\n\nMy aunt remembered helping her pack the parcel. The reel had come back among his belongings the winter he died. Years later, when the family gave the contents of his shed to the museum, somebody put it in a drawer with the old timetables.\n\n“She made that for one person,” my aunt said.\n\nI pointed out that my grandmother had spoken those words to thousands of passengers. She would lean over the rail in her blue coat and deliver the warning even when the only passenger was a dog returning from its rounds on the far bank. What could be private about a sentence half the town could recite?\n\n“Listen past the end,” my aunt said.\n\nI had cut the recording at the scrape of the ramp against stone. Beyond that came forty seconds of wind. Then my grandmother laughed, a little out of breath. “There you are, little fish. You’ve been home and back before breakfast.”\n\nI had never heard her call anybody little fish. I wound the tape back and listened again. My aunt put her hand on the machine.\n\n“That bit stays between us,” I said.\n\n“Good. Now tell me where you think the birthday present starts.”\n\nOutside, the carpenter was testing the handle. Each turn made a soft click. I thought of the panel we had put beside the box. A typical morning on the river, recorded during the last year of the ferry. The date came from the letter, which I had checked for a date and a signature before filing it away. The word typical had come from me.\n\nI rang the retired deckhand who had helped me identify the boat. He remembered the warning perfectly. He also remembered the captain asking the crew to keep quiet on the morning of the recording. My grandmother had wanted her brother to hear the chain. The crew usually played cards on the engine cover, slapping them down hard enough to be heard from the bank.\n\nI crossed out typical. For a moment I felt the relief of having solved a problem. Then I saw that I had solved the easiest one.\n\nAt the planning meeting we had promised the people who worked the crossing that their voices would have a place in the museum. The photographs already gave most of the wall to men in white caps posing beside the wheel. My grandmother was a blue sleeve at the edge of one picture. The other women who had collected fares were missing altogether.\n\nMy aunt studied that sleeve. “If you leave her out, who gets to be remembered?” she asked.\n\nI had expected her to make the decision for me. Instead she walked across the road to buy us tea.\n\nI tried three versions. In the first I kept the warning and added a sentence explaining whom the recording was made for. In the second I took out the voice. The bell rang, the ramp scraped, and the boat seemed to have carried its passengers across by itself. In the third I spoke the warning in my own voice. I sounded like a person reading a fire notice.\n\nThe carpenter came in at a quarter to six. He could leave the back of the box on screws, he said. It would take him ten minutes. The recording could then be changed whenever we liked.\n\nThat made a difference, though less than I first hoped. I could replace the recording on Monday. I could hardly call back a hundred people who had listened on Saturday and ask them to forget a voice.\n\nWhen my aunt returned, I asked if she would tell the story of the dog. I would put my name beside hers and explain that we were remembering the crossing together. We could invite the other fare collectors to record their own accounts, on terms they chose. The original reel could wait while we asked the family whether my grandmother had ever spoken about sharing it.\n\nMy aunt considered this over the rim of her cup. “You’ve got the dog going the wrong way,” she said.\n\nWe were still arguing about the dog when I pressed the red button. At six I handed the carpenter a recording of two women who disagreed about almost everything except the exact sound of a bicycle bell. We had rung it twice for him. He fitted the screws.\n\nOn Saturday a girl turned the handle, listened and turned it again. She looked up at the photograph. “Which one is the lady in blue?”\n\nI told her the name. Then she asked a question I had spent six months preparing to answer.\n\n“What did she sound like?”\n\nMy aunt was beside me. I could feel her waiting. I leaned over the rail we had saved from the ferry, drew a breath and told the girl that I could do a fairly good impression, if she wanted one.",
      "skills": "IM",
      "quiz": [
        [
          "What does the aunt’s question about where the present starts challenge?",
          "The assumption that the greeting alone belongs to the private gift",
          "The date the narrator assigned to the reel",
          "The deckhand’s account of the quiet crossing"
        ],
        [
          "Which principle best describes the solution chosen for opening day?",
          "Keep the worker’s memory present while leaving the original recording undecided",
          "Give the closest relative final authority over each exhibit",
          "Use the most accurate surviving record of an event"
        ]
      ],
      "notes": [
        "The warning and the wind were also recorded for the brother, so trimming the greeting may leave the original question open.",
        "The women offer their own memories and keep the family reel out of the box pending further discussion."
      ],
      "prompts": [
        "What did the narrator first file under equipment?",
        "How does the deckhand’s memory change the wording on the panel?",
        "Why do the removable screws solve only part of the narrator’s problem?",
        "How would you label the new recording so visitors understand exactly what they hear?",
        "Would you draw a boundary between the public warning and the private greeting, and what would justify it?"
      ],
      "objective": "Weigh public memory against the limits of permission"
    }
  ],
  "tr": [
    {
      "title": "Ilık fincan",
      "body": "Mina sabah altıda fırının kapısını kendi anahtarıyla açtı. Babasının mavi fincanı masanın üstündeydi. Elini fincana değdirdi. Hâlâ ılıktı. Kardeşine bir not yazdı. “Babam gelmiş.” Sonra içeriye seslendi. Ses veren olmadı. Arka odaya da baktı. Kimse yoktu. O sırada pencerenin önündeki masaya güneş vurduğunu fark etti. Raftan soğuk bir fincan alıp mavi fincanın yanına koydu. Bir süre sonra iki fincan da ılıktı. Babası gerçekten erken gelmiş olabilirdi. Mina yine de kardeşine bıraktığı notu değiştirdi. Bu kez kâğıda “Babamın fincanını masada buldum” diye yazdı.",
      "skills": "DI",
      "quiz": [
        [
          "Mina mavi fincanın yanına ne koydu?",
          "Soğuk bir fincan",
          "Kâğıda yazdığı notu",
          "Kahvaltı için bir tabak"
        ],
        [
          "Mina ilk notunu neden değiştirmiş olabilir?",
          "Fincanı güneş de ısıtmış olabilirdi",
          "Kardeşi notu önceden okumuştu",
          "Babası geri dönmüştü"
        ]
      ],
      "notes": [
        "Mina raftan aldığı ikinci fincanı da güneş gören yere koydu.",
        "İkinci fincanın da ısınması, Mina’ya ilk gözleminin başka bir açıklaması olabileceğini gösterdi."
      ],
      "prompts": [
        "Mina mavi fincana dokununca ne fark etti?",
        "Masaya düşen güneş ışığı Mina’nın ilk düşüncesini nasıl etkiledi?",
        "Fincanı güneş ısıttıysa babasının fırına uğramış olması yine de mümkün mü?",
        "Birinin az önce mutfağı kullandığını nasıl araştırırsın?",
        "Fincanın yanında ıslak bir kaşık bulunsaydı kimin geldiğini kesin olarak söyleyebilir miydik?"
      ],
      "objective": "Gözlemi tahminden ayırmayı öğren"
    },
    {
      "title": "Tribündeki kırmızı atkı",
      "body": "Tribünün en üst sırasından aşağıya bakarken gözüme kırmızı bir atkı ilişti. Maça ilk kez tek başıma gelmiştim. Ablamın da böyle bir atkısı vardı. El salladım. Aşağıdan bir el kalktı. Arkadaşıma “İşte ablam orada,” dedim. “Yüzünü görebiliyor musun?” diye sordu. Başımı iki yana salladım. Devre arasında yüz kadar kişi ayağa kalktı. Neredeyse hepsinin boynunda aynı kırmızı atkı vardı. Girişte bir kadın gelenlere atkı dağıtıyordu. Az önce el sallayan kişiyi tekrar buldum. Hâlâ el sallıyordu. Bu kez başımı çevirip arkama baktım. Bir adam da ona el sallıyordu.",
      "skills": "IM",
      "quiz": [
        [
          "Kırmızı atkı ablayı bulmakta neden pek işe yaramıyor?",
          "Birçok kişide var",
          "Tribün girişe çok uzak",
          "Rüzgâr atkıyı uçurmuş"
        ],
        [
          "Tribündeki olay hangi düşünceyi destekliyor?",
          "İyi bir ipucu başka olasılıkları elemeyi sağlar",
          "El sallamak yüzü görmekten daha önemlidir",
          "Parlak renkler kolayca seçilir"
        ]
      ],
      "notes": [
        "Aynı atkıyı takan çok kişi olduğundan bu ipucuyla ablayı seçmek zor.",
        "Kırmızı atkı hemen göze çarpıyor ama tribündeki insanların çoğuna uyuyor."
      ],
      "prompts": [
        "Girişteki kadın seyircilere ne dağıtıyor?",
        "Kırmızı atkı başlangıçta neden güçlü bir ipucu gibi görünüyor?",
        "Aşağıdaki kişi ilk seferinde aslında kime el sallamış olabilir?",
        "Aynı renkleri giyen bir kalabalıkta arkadaşını hangi özelliğinden tanırsın?",
        "Tek başına yetersiz kalan iki ipucu birleşince ablayı tanımaya yetebilir mi?"
      ],
      "objective": "Bir ipucunun ayırt edici gücünü değerlendir"
    },
    {
      "title": "Koyu kim tanır?",
      "body": "Sınıfça kasabamızın önündeki küçük koyun haritasını çizmeye karar verdik. Suyun nerede derinleştiğini öğrenmek için kasabanın en yaşlı denizcisi olan Naciye Teyze’ye gittik. İki kayanın arasına bir çizgi çekti. Sonra ördeklerin akşamları nereye gittiğini sorduk. Güldü. “Ben saat dörtte evde olurum. Siz bir de parkın kapısını kilitleyen delikanlıya sorun,” dedi. Delikanlı bizi ağaçların arkasındaki küçük bir gölete götürdü. Her akşam ördekleri orada görüyormuş. Ördekler gelene kadar göletin başında bekledik. Haritamıza iki isim yazdık. Her ismin yanına da o kişinin neyi, günün hangi saatinde gördüğünü ekledik.",
      "skills": "MD",
      "quiz": [
        [
          "Öğrenciler haritaya neden iki isim yazmış?",
          "İki kişi koydaki yaşamın farklı yönlerini biliyor",
          "Suyun derinliği konusunda anlaşamıyorlar",
          "İkisi de harita çizebiliyor"
        ],
        [
          "Delikanlı göletteki ördekleri ne zaman görüyor?",
          "Her akşam",
          "Okul çıkışında",
          "Öğle yemeğinden hemen sonra"
        ]
      ],
      "notes": [
        "Naciye Teyze derin suları, delikanlı ise ördeklerin akşamları nerede toplandığını biliyor.",
        "Delikanlı akşamları parkın kapısını kilitlerken ördekleri gölette görüyor."
      ],
      "prompts": [
        "Naciye Teyze iki kayanın arasına ne çizdi?",
        "Denizci ördekler için neden başka birini öneriyor?",
        "Naciye Teyze’nin yanıtı kendi bilgisine nasıl baktığını düşündürüyor?",
        "Bir okulun çevresindeki gece gürültüsünü kime sorarsın ve neden?",
        "Kışın hangi koşullar delikanlının ördekler hakkındaki gözlemlerini yanıltıcı kılabilir?"
      ],
      "objective": "Soruyu doğru kişiye yöneltmeyi öğren"
    },
    {
      "title": "Pirinç jeton",
      "body": "Eski otelin havuzu pazar günleri halka açılıyordu. Dışarıdaki levhada “Giriş için pirinç jeton şarttır” yazıyordu. Yusuf cebindeki son parayla köşedeki dükkândan bir jeton aldı. Havuzdaki görevli ona ikinci bir levha gösterdi. On iki yaşından küçük çocukların yanında bir yetişkin bulunması gerekiyordu. Yusuf on bir yaşındaydı. Basamağa oturup ilk levhayı yeniden okudu. İçerideki herkes jetonla girmişti. Levhada yazan doğruydu. Oysa dükkân sahibi ona “Jetonu al, havuza girersin” demişti. Yusuf parasını geri almak için dükkâna doğru yürüdü. Yolda, kendisinden küçük iki çocuğun babalarıyla birlikte havuza girdiğini gördü.",
      "skills": "VI",
      "quiz": [
        [
          "Levhada geçen “şarttır” sözü ne anlama geliyor?",
          "Giriş için gereklidir",
          "Kapıda ücretsiz verilir",
          "İsteyene ayrılır"
        ],
        [
          "Levhadaki bilgi doğruyken dükkân sahibi nasıl yanılmış olabilir?",
          "Çocuklar için ek bir koşul vardı",
          "Havuz yaz boyunca kapalı kalacaktı",
          "Jeton yalnızca hafta içi geçerliydi"
        ]
      ],
      "notes": [
        "Jetonu olmayan biri havuza giremez.",
        "Yusuf jeton alarak ilk şartı yerine getirdi ama yanında bir yetişkin de bulunmalıydı."
      ],
      "prompts": [
        "Yusuf’un havuza girebilmesi için hangi iki koşul gerekliydi?",
        "Dükkân sahibinin sözü ilk levhadaki bilgiyi nasıl aşıyor?",
        "Yusuf içeride gördüğü bir yetişkinin jetonu hakkında ne çıkarabilir?",
        "Bir çocuğun havuz ziyaretini planlayabilmesi için levhaya ne yazardın?",
        "Tamamen doğru bir duyuru çoğu ziyaretçiyi yine de yanıltabilir mi?"
      ],
      "objective": "Gerekli koşulla yeterli koşulu ayırt et"
    },
    {
      "title": "Boş koltuk",
      "body": "Oyunun arasında bir adam Rana’nın yanındaki koltuğu gösterdi. “Burası boş mu?” diye sordu. Rana koltuğa baktı. Arkadaşı su almaya gitmiş, çantasını da yanına almıştı. Adamın ağır paltosunu bir dakikalığına koltuğa bırakmak istediğini sanan Rana “Evet” dedi. Adam oturdu. Arkadaşı geri gelince adam itiraz etti. Ona göre Rana kendisine oturabileceğini söylemişti. Rana da doğruyu söylediğinde ısrar ediyordu. Salon görevlisi yedek bir sandalye getirdi ve ikisine de iki soru sordu. Adam geldiğinde koltukta oturan var mıydı? Birinin o koltuğa geri dönmeye hakkı var mıydı? İkisi de ilk soruya hayır, ikinciye evet dedi.",
      "skills": "MD",
      "quiz": [
        [
          "Görevlinin soruları neyi açığa çıkardı?",
          "“Boş” sözcüğünün iki anlamını",
          "Bilet fiyatı konusunda bir anlaşmazlığı",
          "Aynı yere iki bilet satıldığını"
        ],
        [
          "Rana, adamın ne yapacağını sanmıştı?",
          "Paltosunu kısa süreliğine bırakacağını",
          "Sandalyeyi alıp koridora taşıyacağını",
          "Arkadaşının çantasını tutacağını"
        ]
      ],
      "notes": [
        "Kimsenin oturmadığı bir koltuk, geri dönecek birine ayrılmış olabilir.",
        "Rana adamın ağır paltosunu bir an için koltuğa koymak istediğini düşündü."
      ],
      "prompts": [
        "Rana’nın arkadaşı su almaya giderken yanına ne aldı?",
        "Görevli iki soruyla “boş” sözcüğünün hangi anlamlarını ayırıyor?",
        "Adam neden koltuğa oturmasına izin verildiğini düşünmüş olabilir?",
        "Salonda oturacak yer ararken aynı karışıklığı önlemek için ne sorarsın?",
        "Sözcüğün iki anlamı da açıklanmışsa adamın itirazını değerlendirmek için başka ne bilmek gerekir?"
      ],
      "objective": "Anlaşmazlığa yol açan sözcüğü bul"
    },
    {
      "title": "Fırıncının itirazı",
      "body": "Gece pazarındaki toplantıda başkan basit bir kural önerdi. Kapanıştan önce tezgâhını bırakan esnaf ertesi hafta pazara çıkamayacaktı. Böylece akşam kalabalığı seyrelir seyrelmez mallarını toplayan satıcıların önüne geçmeyi umuyordu. Fırıncı, herkesin bir an için kaybolmuş bir çocuğu evine götürmek üzere tezgâhından erken ayrılan bir komşusunu düşünmesini istedi. Birkaç satıcı böyle bir durumda komşularının cezadan muaf tutulması gerektiğini söyledi. Başkan da onlara katıldı. Başka hangi durumlarda istisna tanınabileceğini sordu. Çok geçmeden önündeki kâğıt dolmuştu. Çıraklardan biri, “Geç saatte gelen müşteriye karşı sorumluluğumuz tam olarak ne?” diye sordu. Esnaf, işi çıkan birinin tezgâhına sırayla bakmayı tartışmaya başladı.",
      "skills": "IV",
      "quiz": [
        [
          "Fırıncı kaybolan çocuk örneğini neden vermiş olabilir?",
          "Kuralın kapsamını sorgulamak için",
          "Müşteri sayısındaki düşüşü açıklamak için",
          "Ek çalışma ücretini belirlemek için"
        ],
        [
          "Metinde cezadan “muaf tutulmak” ne anlama geliyor?",
          "Ceza almamak",
          "Cezayı daha sonra ödemek",
          "Başka birinin cezasını üstlenmek"
        ]
      ],
      "notes": [
        "Erken ayrılmanın haklı görülebileceği bir durum, herkesi kapsayan kuralı tartışmaya açıyor.",
        "Satıcılar bu durumda komşularına yaptırım uygulanmamasını istiyor."
      ],
      "prompts": [
        "Başkan başlangıçta nasıl bir ceza önerdi?",
        "Kaybolan çocuk örneği önerilen kuralı nasıl sınıyor?",
        "Uzun bir istisna listesi başkanı neden düşündürebilir?",
        "Bir satıcının işi çıktığında geç gelen müşterileri hangi kuralla korursun?",
        "Tek bir güçlü karşı örnek, erken ayrılma konusunda bütün sınırların kaldırılmasını gerektirir mi?"
      ],
      "objective": "Bir kuralı karşı örnekle sına"
    },
    {
      "title": "Düzeltme için on beş dakika",
      "body": "Şenlik programında kostüm ödülünü tasarımcı Ela’nın kazandığı yazıyordu. Oysa ödüle değer bulunan çizimi Ela şehir dışındayken yardımcısı Nuri yapmıştı. Kurul zarfın üstündeki adı çizimin altındaki adla karıştırmıştı. Ela hatayı programın ilk baskısını eline alınca fark etti. Ödülün kendisine ait olduğunu hiç söylememişti. Üstelik kurulun elinde Nuri’nin imzasını açıkça taşıyan çizim de vardı. Ela konuyu orada kapatabilirdi. Yine de matbaacıya programların tümünü basmaya ne zaman başlayacağını sordu. “On beş dakika sonra,” dedi matbaacı. Ela telefona uzandı. Programdaki hatanın sorumluluğu hangi andan itibaren kısmen Ela’ya da ait sayılırdı? Bu soruya verilebilecek bir yanıt, Ela’nın hem hatayı öğrendiği hem de müdahale edebilecek durumda olduğu ana dikkat çekiyor.",
      "skills": "MI",
      "quiz": [
        [
          "Ela’nın programı görünce karşılaştığı asıl mesele nedir?",
          "Bir yanlışı düzeltmeden bırakmanın sorumluluğu",
          "İşyerinde üretilen tasarımın kime ait olduğu",
          "Son anda değişen baskının ücreti"
        ],
        [
          "Ela’nın müdahale edebileceği görüşünü hangi ayrıntı en çok güçlendiriyor?",
          "Baskı hâlâ değiştirilebilirdi",
          "Nuri yardımcısı olarak çalışıyordu",
          "Kurul zarfın üstünü okumuştu"
        ]
      ],
      "notes": [
        "Öykü, hatayı fark eden birinin o hatanın sürmesinden ne zaman sorumlu tutulabileceğini soruyor.",
        "Matbaacının yanıtı tüm programlar basılmadan önce Ela’nın harekete geçebileceğini gösteriyor."
      ],
      "prompts": [
        "Ödül kazanan çizimin altında kimin imzası vardı?",
        "Zarfın üzerindeki ad kurulun yanılmasında nasıl rol oynadı?",
        "Matbaacının yanıtı Ela’nın sorumluluğunu neden etkileyebilir?",
        "Bir raporda başkasının yaptığı işi kendi adının altında görsen ne yaparsın?",
        "Ela hatayı şenlikten sonra öğrenseydi Nuri’ye karşı hâlâ bir sorumluluğu olur muydu?"
      ],
      "objective": "Sessiz kalmanın sorumluluğunu tartış"
    },
    {
      "title": "Batıya bakan pencere",
      "body": "Müzik okulunda akşam nöbeti tutan iki öğrenciye birer sınıfın penceresini kapatma görevi verilmişti. İkisi de radyoda o gece şiddetli yağmur beklendiğini duydu. İkisi de son otobüse yetişme telaşıyla pencereyi açık bırakıp çıktı. Her iki sınıfta da pencerenin önünde el yazısıyla çoğaltılmış birer deste nota vardı. Rüzgâr yağmuru batıya bakan pencereden içeri savurdu. Yüz sayfa kâğıt hamura döndü. Öteki sınıftaki kâğıtlar kupkuruydu. Müdür iki öğrenciye de aynı uyarıyı yaptı. Batıdaki sınıftan sorumlu olan öğrenciden bir de eski bir ses kaydını dinleyerek notaları yeniden yazmaya yardım etmesini istedi. Öğrenci kendi cezasını rüzgârın belirlemesine itiraz etti. Müdür, uyarıları yapınca ceza meselesinin kapandığını söyledi. Geriye bir mesele daha kalıyordu. Cuma günü konser vardı.",
      "skills": "MI",
      "quiz": [
        [
          "Müdür nasıl bir ayrım yapıyor?",
          "Kusur eşit olsa da giderilecek zarar değişebilir",
          "Uyarının ağırlığını zararın maddi değeri belirlemelidir",
          "Büyük zarar büyük dikkatsizliğin göstergesidir"
        ],
        [
          "Öğrencinin itirazından ne anlaşılıyor?",
          "Notaları yeniden yazmayı ek bir ceza sayıyor",
          "Hava tahminine güvenmiyor",
          "Okulun cuma gününe kadar notalara ihtiyaç duyacağından kuşku duyuyor"
        ]
      ],
      "notes": [
        "Uyarılar aynı kusura karşılık gelirken notaları yazma işi ortaya çıkan zararı gidermeye yöneliktir.",
        "Öğrenci ek işi rüzgârın belirlediği bir ceza olarak görüyor."
      ],
      "prompts": [
        "Batıdaki sınıfta notalar nasıl kullanılamaz hâle geldi?",
        "İki öğrencinin o akşamki kararları hangi açılardan birbirine benziyor?",
        "Konserin tarihi müdür için neden önemli olabilir?",
        "İki öğrenci de ertesi akşam nöbetçi olsa notaları yazma işini nasıl paylaştırırdın?",
        "Kişinin kusuru aynı kalırken zararı giderme yükümlülüğünün rastlantıya bağlı olması adil mi?"
      ],
      "objective": "Kusurla zararı giderme yükümlülüğünü ayırt et"
    },
    {
      "title": "Sessizliğin bedeli",
      "body": "Belediye meydanı araç trafiğine kapatıp bahçeye dönüştürdü. Daha ilk yaz satranç masaları doldu, çocuklar sabun köpüklerinin peşinde koşturdu, mahallede ölçülen ortalama gürültü belirgin biçimde azaldı. Gelgelelim esnafa mal getiren bütün kamyonetler artık meydanın arkasındaki daracık sokaktan geçiyordu. O sokaktaki evlerde sabah altıdan itibaren mutfak askılarındaki fincanlar birbirine çarpıyordu. Sonbahardaki değerlendirme toplantısında bir meclis üyesi denemenin başarılı olduğunu söyledi. Arka sokaktaki artış hesaba katıldığında bile mahalle genelinde gürültü azalmıştı. Sokak sakinlerinden biri ölçümlerin sokak sokak gösterilmesini istedi. Hesaba itirazı yoktu. Kazancın ve kaybın mahalle içindeki dağılımını meclis üyesinin nasıl savunacağını merak ediyordu. O akşam ilk kez biri kamyonetlerin satranç oynayanlar gelmeden önce bir saatliğine meydana girmesine izin vermeyi önerdi.",
      "skills": "VI",
      "quiz": [
        [
          "Sokak sakininin söz ettiği “dağılım” neyle ilgili?",
          "Hangi sokakların rahatladığı ve hangilerinin yükünün arttığıyla",
          "Kamyonetlerin geliş saatleriyle",
          "Gürültü ölçümünde kullanılan yöntemlerle"
        ],
        [
          "Sokaklara göre hazırlanmış bir harita ortalamaya ne katabilir?",
          "Fazladan gürültüye hangi evlerin katlandığını gösterebilir",
          "Gelecek yaz kaç kamyonet geleceğini önceden haber verebilir",
          "En sessiz saati belirleyebilir"
        ]
      ],
      "notes": [
        "Sokak sakini sessizliğin nerede arttığını ve nerede azaldığını görmek istiyor.",
        "Tek bir sokağa yığılan trafiği mahallenin ortalama gürültüsünden anlamak güçtür."
      ],
      "prompts": [
        "Kamyonetler bahçe açıldıktan sonra hangi yolu kullanıyor?",
        "Aynı ölçümler hem meclis üyesini hem de sokak sakinini nasıl haklı çıkarabilir?",
        "Sokak sakini hesabı doğru bulduğu hâlde neden itiraz edebilir?",
        "Okul bahçesini sessizleştiren bir değişikliğin bir sınıfa daha fazla gürültü taşıyıp taşımadığını nasıl sınarsın?",
        "Çoğunluk ortak bir bahçe uğruna bir sokağın sabah sessizliğinden vazgeçmesine hangi koşullarda karar verebilir?"
      ],
      "objective": "Ortak bir yararın bedelini kimin ödediğini belirle"
    },
    {
      "title": "İkinci davet",
      "body": "Derya’ya gelen davetiyede sekiz öğrencinin bir seramik atölyesinde elin biçimini inceleyeceği yazıyordu. Yıllarca balık ağı örmekten parmakları eğrilmişti. Modellik yapmayı kabul etti. Öğrencilerin kilden bir başparmağı fincanın kenarına nasıl yaslayacaklarını bulmaya çalışmaları çok hoşuna gitti. Son dersin bitiminde öğretmen, büyük bir mağazanın bu çalışmaları vitrininde sergilemek istediğini açıkladı. Üstlerine de yeni bir el kreminin reklamı asılacaktı. Öğretmen, eserlerin öğrencilere ait olduğunu, öğrencilerin de tek tek izin verdiğini söyledi. Derya en sevdiği fincanı ters çevirdi. Adının ve soyadının baş harflerini kile işlemişlerdi. Derya, “Harfleri silseniz bile o eller benim ellerim. İnsanlar o kremi tavsiye ettiğimi düşünecek. Buna da birlikte karar versek olmaz mı?” diye sordu. Öğretmen temiz bir kâğıt çıkarıp ikinci bir davetiye yazmaya koyuldu.",
      "skills": "DI",
      "quiz": [
        [
          "İlk davetiyede nasıl bir çalışmadan söz ediliyordu?",
          "Elin biçiminin inceleneceği bir dersten",
          "Halka açık bir sergiden",
          "Bir mağazanın vitrini için düzenlenen seramik atölyesinden"
        ],
        [
          "Baş harfleri silmek Derya’yı neden ikna etmiyor?",
          "Ellerinin kullanıldığı reklamda söz hakkı istiyor",
          "Eserlerde emeğinin belirtilmesini istiyor",
          "Sergilenecek fincanları seçmek istiyor"
        ]
      ],
      "notes": [
        "Derya elin biçimini inceleyecek sekiz öğrenciye modellik etmek üzere çağrılmıştı.",
        "Derya adı görünmese bile elleriyle bir ürünün reklamının yapılması konusunda söz sahibi olmak istiyor."
      ],
      "prompts": [
        "Derya kaç öğrenciye modellik yapmayı kabul etti?",
        "İlk davetle ikinci davet arasında ne değişti?",
        "Atölyede geçirdiği saatlerden hoşlanan Derya vitrinden niçin rahatsız olabilir?",
        "Özel derste arkadaşının çizdiği bir resmi reklamda kullanmadan önce ne sorardın?",
        "Sanatçı eserini tamamladıktan sonra modelin söz hakkı ne kadar sürmeli?"
      ],
      "objective": "Kullanım amacı değişince izni yeniden değerlendir"
    },
    {
      "title": "Üç jüri üyesi ve bir uçurtma",
      "body": "Bir uçurtmanın sergiye kabul edilmesi iki koşula bağlı. En az bir dakika yardım almadan uçması ve bütünüyle daha önce başka bir işte kullanılmış malzemelerden yapılması gerekiyor. Jürinin üç üyesi mavi bir uçurtmayı inceliyor. Ada’ya göre iki koşul da sağlanmış. Bora uçuşu yeterli buluyor ama ipin yeni olduğundan kuşkulanıyor. Cem ipi eski bir koliden söktüğünü hatırlıyor, gelgelelim uçurtmayı havalandıranların ellerini geç çektiğini düşünüyor. Tutanakları hazırlayan görevli, uçuş için de malzeme için de ikişer olumlu oy sayıyor. Uçurtmayı kataloğa ekliyor. Tam o sırada jüri başkanı üyelerden uçurtmayı sergiye kabul edenlerin el kaldırmasını istiyor. Bir tek Ada elini kaldırıyor. Üç üye de aynı kuralı tutarlı biçimde uyguladı. Katalog öğlen baskıya girecek. Jürinin, ikisi de doğru olan bu sayımlardan hangisini esas alacağına karar vermek için bir saati var.",
      "skills": "IM",
      "quiz": [
        [
          "Neden yalnızca Ada el kaldırıyor?",
          "Diğer iki üyeye göre birer koşul eksik",
          "Öteki üyeler kuralı farklı yorumluyor",
          "Hem uçuşu izleyen hem de ipi yakından inceleyen tek kişi Ada"
        ],
        [
          "Jürinin çözmesi gereken temel sorun hangisi?",
          "Koşulları tek tek mi yoksa kabul kararını mı oylayacağı",
          "Üyelerden birini değiştirip değiştirmeyeceği",
          "Eski ipin kullanılmış malzeme sayılıp sayılmayacağı"
        ]
      ],
      "notes": [
        "Bora ipe, Cem uçuşa itiraz ettiği için ikisi de uçurtmayı kabul etmiyor.",
        "Üyelerin görüşlerini iki farklı biçimde saymak birbirine zıt kararlarla sonuçlanıyor."
      ],
      "prompts": [
        "Cem uçurtmanın hangi koşulu sağladığını düşünüyor?",
        "Görevli her koşul için ikişer olumlu oyu nasıl buluyor?",
        "Oyları aynı yöntemle yeniden saymak neden anlaşmazlığı çözmez?",
        "İki koşullu bir film ödülünde nasıl bir oylama kuralı koyardın?",
        "Jüri üyelerinin uzmanlık alanları farklıysa hangi oylama yöntemini seçersin, neden?"
      ],
      "objective": "Gerekçeleri ve sonucu ayrı ayrı oylamayı karşılaştır"
    },
    {
      "title": "Karşı kıyıdan bir ses",
      "body": "Öğleden sonra saat iki buçukta anneannem, vapurla iskele arasındaki boşluğa dikkat etmemi söyledi. Anneannemi kaybedeli dokuz yıl olmuştu. Eski vapur iskelesinin bilet gişesinde, başımda kocaman bir kulaklıkla katlanır bir sandalyeye oturmuş, bant dinliyordum. Bir an ayaklarımı yerden çektim.\n\nMakaranın üstüne yeşil kalemle İLK SEFER yazılmıştı. Yazıyı nerede görsem tanırdım. Bir zamanlar mutfağımızdaki bütün kavanozların üstünde bu yazıyla yazılmış etiketler vardı. Şeker kavanozunun üstünde bile. Oysa evde toz şekeri başka bir şeyle karıştırabilecek tek bir kişi yoktu.\n\nVapurun iki kıyı arasında gidip geldiği yere yıllar önce bir yaya köprüsü yapıldı. Cumartesi günü belediye başkanı eski bekleme salonunda küçük bir müzenin açılışını yapacaktı. İçeri girenler tahta bir kutunun yanındaki pirinç kolu çevirdiklerinde vapurla karşıya geçen bir yolcunun duyduğu sesleri duyacaklardı. Tahta döşemenin üstünde sürüklenen bir zincir. İki kez çalan bir bisiklet zili. Ardından anneannemin uyarısı. Sesi öyle yakından geliyordu ki insan yanağında soluğunu duyacak gibi oluyordu.\n\nAltı aydır bu sesleri bir araya getirmeye çalışıyordum. Akşam altıda kaydın son hâlini marangoza teslim edecektim. Marangoz da düzeneği kutunun içine yerleştirip arkasını kapatacaktı. Geriye ufacık bir iş kalmıştı. Duvara yazılacak aile adında yanlışlık olmasın diye teyzemi çağırmıştım. Gelmişken ona kaydı da dinletmek istedim.\n\nBilet gişesinin önünde eskiden yolcuların bozuk para bıraktıkları küçük bir oyuk vardı. Teyzem çantasından bir madeni para çıkarıp oyuğa bıraktı. “Bir bilet lütfen,” dedi. Ben de oyuna katıldım. Masadaki kâğıtlardan birinin köşesini yırtıp uzattım. Teyzem kâğıdı alıp pardösüsünün cebine yerleştirdi. Bütün bunlar olurken ikimiz de gülüyorduk.\n\nGözlerini yumdu. Bisiklet zili çalınca yüzüne bir gülümseme yayıldı. Anneannemin sesini duyar duymaz kulaklığı çıkardı.\n\n“Sen bunu nereden buldun?”\n\nMakarayı uzattım. Elinde evirip çevirdi, arkasında bir şey arıyor gibiydi. “Mektubu da buldun mu?”\n\nBir mektup vardı gerçekten. İlk sayfasında üç tane pil ve bir parça kablo istendiği için tarihine ve imzasına bakıp malzeme dosyasına kaldırmıştım. İkinci sayfada anneannem neden ödünç bir ses kayıt cihazı istediğini anlatıyordu. En küçük erkek kardeşi iç kesimlerde bir kasabaya, değirmende çalışmaya gitmiş. Yazdığı her mektupta suyun sesini ne kadar özlediğinden söz ediyormuş. Anneannem de doğum gününde ona vapurda geçen bir sabahı göndermeyi düşünmüş.\n\nTeyzem paketi hazırlarken annesine yardım ettiğini hatırlıyordu. Dayısının öldüğü kış makara eşyaları arasından çıkmış, eve geri gelmiş. Yıllar sonra ailecek kulübesinde ne var ne yok müzeye bağışladıklarında biri makarayı eski sefer tarifelerinin durduğu çekmeceye koymuş.\n\n“Annem o kaydı tek bir kişi için yapmış,” dedi teyzem.\n\nAnneannemin aynı sözleri binlerce yolcuya söylediğini hatırlattım ona. Sırtında mavi paltosuyla korkuluktan sarkar, vapurda karşı kıyıdaki gezintisinden dönen köpekten başka yolcu olmadığı günlerde bile o uyarıyı yapardı. Kasabanın yarısının ezbere bildiği bir cümlenin nesi özel olabilirdi ki?\n\n“Bir de sonrasını dinle bakalım,” dedi teyzem.\n\nBen kutuya girecek kaydı iskelenin taşlarına sürten kapağın gıcırtısıyla bitirmiştim. Bantta gıcırtının ardından kırk saniye kadar rüzgâr sesi vardı. Sonra anneannem güldü. Biraz soluk soluğaydı. “Hadi bakalım küçük balığım. Daha kahvaltını etmeden evine geldin de geri bile döndün.”\n\nAnneannemin birine küçük balığım dediğini ömrümde duymamıştım. Bandı geri sarıp bir daha dinledim. Teyzem elini cihazın üstüne koydu.\n\n“Orası ikimizin arasında kalır,” dedim.\n\n“Peki. Şimdi sen bana söyle, sence doğum günü hediyesi nerede başlıyor?”\n\nMakaranın ucunda, anneannemin kayda nereden başlanacağını göstermek için yapıştırdığı incecik bir parça kırmızı kâğıt vardı. Parmağımla kâğıdın ucunu düzelttim. Kardeşi bu kâğıdı görmüş müydü acaba? Makarayı cihaza kendi mi takmıştı? Evinde tek başına mı dinlemişti, yoksa değirmendeki arkadaşlarını da akşam yemeğine çağırıp hep birlikte mi gülmüşlerdi o son sözlere? Teyzem de bu konuda benim kadarını biliyordu.\n\nDışarıda marangoz kutunun kolunu deniyordu. Her çevirdiğinde hafif bir tıkırtı duyuluyordu. Kutunun yanına koyduğumuz levhayı düşündüm. Üzerinde “Vapur seferlerinin son yılında kayda alınmış, nehirde sıradan bir sabah” yazıyordu. Tarihi mektuptan almıştım. Sıradan sözcüğünü ben eklemiştim.\n\nDaha önce hangi vapurun sesini dinlediğimizi anlamama yardım eden emekli gemiciyi aradım. Anneannemin yolcuları nasıl uyardığını çok iyi hatırlıyordu. O sabah kaptanın bütün mürettebattan sessiz olmalarını istediğini de hatırlıyordu. Anneannem kardeşinin zincirin sesini duymasını istemiş. Oysa gemiciler sabahın ilk seferinde genellikle motor kapağının üstünde iskambil oynar, kâğıtları kıyıdan duyulacak kadar sert vururlarmış.\n\nElime bir kalem alıp sıradan sözcüğünün üstünü çizdim. Bir an için bir sorunu çözmüş olmanın rahatlığını duydum. Sonra çözülmesi en kolay olanı seçtiğimi fark ettim.\n\nMüzeyi tasarlarken vapurda çalışanlara bir söz vermiştik. Bu müzede onların da sesi duyulacaktı. Duvardaki fotoğrafların çoğunda ellerini dümene dayamış, beyaz kasketli adamlar poz veriyordu. Anneannemden bir fotoğrafın köşesinde mavi bir palto kolu kalmıştı. Vapurda bilet kesen öteki kadınlar hiçbir kareye girememişti.\n\nTeyzem epeyce bir süre o mavi kola baktı. “Onun sesini de çıkarırsan geriye kim kalacak?” diye sordu.\n\nO ana kadar içten içe benim yerime karar vermesini beklediğimi anladım. Teyzem karşıdan iki bardak çay almaya gitti.\n\nÜç ayrı kayıt hazırlayıp sırayla dinledim. İlkinde anneannemin uyarısını bıraktım, başına kaydı kimin için yaptığını anlatan bir cümle ekledim. İkincisinde sesini çıkardım. Bisikletin zili çaldı, kapak taşa sürttü. Sanki vapur yolcularını kendi başına karşıya geçirmişti. Üçüncüsünde uyarıyı ben okudum. Kendi sesim kulağıma yangın talimatı okuyan bir görevlinin sesi gibi geldi.\n\nAltıya çeyrek kala marangoz içeri girdi. İstersem kutunun arkasını tutkalla yapıştırmak yerine vidalayabilirdi. On dakikasını alırdı. Böylece kaydı canımız ne zaman isterse değiştirebilirdik.\n\nİlk anda pek sevindim. Sonra düşündüm. Pazartesi sabahı gelir, vidaları söker, başka bir kayıt koyabilirdim. Peki cumartesi günü anneannemi dinlemiş yüz kişiyi geri çağırıp o sesi unutmalarını nasıl isteyecektim?\n\nGişenin camından dışarı baktım. Köprüden bisikletli bir kadın geçiyordu. Arkasında, sepetin içinde küçük bir köpek vardı. Kadın gözden kaybolana kadar baktım. Vapurun köpeğini bana ilk kimin anlattığını çıkarmaya çalıştım. Ben doğduğumda vapur çoktan seferden kalkmıştı. Gözümün önüne gelen o mavi paltoyu bile birinin anlatmış olması gerekiyordu.\n\nTeyzem çaylarla dönünce ona köpeğin hikâyesini anlatmak isteyip istemediğini sordum. Levhaya ikimizin adını yan yana yazacaktım. Ziyaretçiler o günleri birlikte hatırlamaya çalıştığımızı bileceklerdi. Bilet kesen öteki kadınları da davet edebilirdik. Her biri neyi anlatacağına, anlattıklarını kimlerin dinleyebileceğine kendisi karar verirdi. Bu arada ailede anneannemin o bandı başkalarına dinletmek konusunda ne düşündüğünü bilen biri var mı diye araştırırdık. Makara biraz daha bekleyebilirdi.\n\nTeyzem çay bardağının üstünden bana baktı. “Bir kere sen o köpeği ters yöne götürüyorsun,” dedi.\n\nKırmızı düğmeye bastığımda köpeğin hangi kıyıda oturduğunu hâlâ tartışıyorduk. Saat altıda marangoza bir bisiklet zilinin tam olarak nasıl çaldığı dışında pek az konuda anlaşabilen iki kadının sesini teslim ettim. Zili de onun için iki kere çalmıştık. Marangoz kutunun arkasını vidaladı.\n\nCumartesi sabahı küçük bir kız kolu çevirdi, kaydı sonuna kadar dinledi, sonra kolu bir daha çevirdi. Başını kaldırıp fotoğrafa baktı. “Şu mavi paltolu kadın kim?” diye sordu.\n\nAdını söyledim. Sonra altı aydır cevap vermeye hazırlandığım soruyu sordu.\n\n“Sesi nasıldı?”\n\nTeyzem yanı başımdaydı. Benim ne diyeceğimi beklediğini hissediyordum. Eski vapurdan söküp müzeye getirdiğimiz korkuluktan aşağı doğru sarktım. Derin bir soluk aldım. İsterse anneannemin sesini epeyce iyi taklit edebileceğimi söyledim kıza.",
      "skills": "IM",
      "quiz": [
        [
          "Teyze hediyenin nerede başladığını sorarak hangi varsayımı sorguluyor?",
          "Yalnızca sondaki sözlerin özel olduğunu",
          "Mektupta yazılı tarihin kaydın yapıldığı yıla ait olduğunu",
          "Gemide çalışanların genellikle yüksek sesle iskambil oynadığını"
        ],
        [
          "Açılış günü için bulunan çözüm neyi amaçlıyor?",
          "Asıl kaydı bekletirken biletçinin anısını yaşatmayı",
          "Aileyi ilgilendiren her sergide son sözü en yakın akrabaya bırakmayı",
          "O sabahın en doğru belgesini sunmayı"
        ]
      ],
      "notes": [
        "Uyarı ve rüzgâr sesi de kardeş için kaydedildiğinden yalnızca son sözleri çıkarmak sorunu çözmeyebilir.",
        "İki kadın kendi anılarını paylaşarak aileyle konuşmak için zaman kazanıyor."
      ],
      "prompts": [
        "Anlatıcı malzeme dosyasına neyi kaldırmıştı?",
        "Emekli gemicinin anlattıkları levhayı nasıl değiştiriyor?",
        "Kutunun arkasını vidalamak sorunun neden yalnızca bir kısmını çözüyor?",
        "Ziyaretçilerin ne dinlediklerini tam olarak anlamaları için yeni levhaya ne yazardın?",
        "Yolculara yapılan uyarıyla kardeşe söylenen sözler arasına bir sınır çizer miydin, neye dayanarak?"
      ],
      "objective": "Ortak hafızayla kişisel iznin sınırlarını birlikte tart"
    }
  ]
};
if (typeof module !== 'undefined') module.exports = philosophyCourse;
