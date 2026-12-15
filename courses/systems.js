'use strict';

const systemsCourse = {
  "id": "systems",
  "name": {
    "en": "Systems Thinking",
    "tr": "Sistem Düşüncesi"
  },
  "icon": "map",
  "levels": [
    1,
    1,
    2,
    2,
    2,
    3,
    3,
    4,
    4,
    5,
    5,
    5
  ],
  "en": [
    {
      "title": "A rack by the door",
      "body": "Nine blue umbrellas stood in a rack by the library door. Anyone could borrow one and bring it back later. On Monday morning, Kim counted the umbrellas and took a photo. On her way home that evening, she took another photo. There were still nine. “A quiet day,” she said. The librarian laughed. Six people had borrowed umbrellas and six had returned them. The number in the rack at any one time is a stock. The number going out each day is a flow. Kim needed a list to see that part of the story.",
      "skills": "DV",
      "quiz": [
        [
          "How many people took an umbrella on Monday?",
          "Six people",
          "Three",
          "All nine readers"
        ],
        [
          "What does “stock” mean at this library?",
          "Umbrellas in the rack at a given moment",
          "The day’s returns",
          "Every umbrella taken home this week"
        ]
      ],
      "notes": [
        "The librarian counted six loans and the same number of returns.",
        "A stock is the amount present when Kim counts."
      ],
      "prompts": [
        "Where did the library keep its blue umbrellas?",
        "How could both photos show nine umbrellas on a busy day?",
        "What might a third photo taken at noon reveal?",
        "How could you track the use of a shared box of pencils?",
        "Can two matching photos tell you whether a rack was ever empty during the day?"
      ],
      "objective": "Distinguish a stock from a flow"
    },
    {
      "title": "The postcard pile",
      "body": "Omar arrived at the radio station with a large bag of postcards. The station played a song for each card it received. There were already twenty cards waiting on the table. That afternoon the host played twelve requests and moved those cards into a drawer. Omar put eight new ones on the table. His friend saw him add the cards and asked why the pile looked smaller. Omar held up the twelve from the drawer. “We need to count both ways,” he said.",
      "skills": "IM",
      "quiz": [
        [
          "How many requests were waiting at the end?",
          "Sixteen cards",
          "Eight",
          "Twenty new postcards"
        ],
        [
          "Why did the pile shrink while new cards were arriving?",
          "More cards left than arrived",
          "The host played two songs per request",
          "Some listeners changed stations"
        ]
      ],
      "notes": [
        "The pile started at twenty, lost twelve and gained eight.",
        "Twelve cards left the pile while only eight joined it."
      ],
      "prompts": [
        "How many requests did the radio host play that afternoon?",
        "Why does counting only the new postcards give a misleading picture?",
        "What happens to the pile tomorrow if ten cards arrive and ten songs are played?",
        "How would you track the number of unread messages in an inbox?",
        "When might a smaller pile of postcards be a poor sign of a show’s success?"
      ],
      "objective": "Work out how a stock changes"
    },
    {
      "title": "A window full of plants",
      "body": "At first there was one pot of mint in the ground floor window. A neighbour asked for a cutting, a small piece of the plant that could grow roots. Soon there were two windows with mint. People walking home saw the pots and stopped to ask for cuttings of their own. Each new window gave more people a chance to notice the plants. The gardeners called this a reinforcing loop. More visible mint led to more requests, and those requests led to more visible mint. By autumn nearly every sunny window had a pot. The gardeners still had cuttings to offer, but few neighbours had space left.",
      "skills": "MI",
      "quiz": [
        [
          "What connects the two sides of the mint loop?",
          "Each new pot attracts more requests for cuttings",
          "The neighbours take turns watering",
          "Every pot needs light from the same window"
        ],
        [
          "Why might the loop weaken by autumn?",
          "Few sunny spots remain",
          "People have stopped walking past the block",
          "Mint can grow only in spring"
        ]
      ],
      "notes": [
        "Each visible plant can lead to another request and another visible plant.",
        "The supply of suitable windows limits how many more pots can appear."
      ],
      "prompts": [
        "What is a cutting in the story about mint?",
        "How does a window with mint help create another one?",
        "What might happen if everyone moved their plants to a quiet back room?",
        "How could displaying student drawings encourage more people to draw?",
        "What evidence would help distinguish the effect of seeing the pots from the effect of a gardening class?"
      ],
      "objective": "Trace a reinforcing loop through a neighbourhood"
    },
    {
      "title": "The chalk line in the clay box",
      "body": "In the pottery room a chalk line marked the amount of clay the class wanted to keep in a wooden box. Each Friday, Lea checked how far the clay had fallen below the line. A large gap meant a large order for Monday. A small gap meant a small one. When a class cancelled and the clay stayed at the line, Lea placed no order. The gap itself guided an action that would close it. This is a balancing loop. Even when students used different amounts each week, the box began each Monday with enough clay for the next class.",
      "skills": "VI",
      "quiz": [
        [
          "What does “gap” describe in Lea’s ordering rule?",
          "The amount of clay missing from the box",
          "Time between the two classes",
          "An empty shelf near the door"
        ],
        [
          "How would Lea respond if the teacher raised the line while the clay stayed at its old mark?",
          "Order more clay",
          "Skip the next delivery",
          "Send the old supply back"
        ]
      ],
      "notes": [
        "The chalk mark lets Lea measure the difference between the supply on hand and the amount the class wants.",
        "The new target creates a gap even though the quantity in the box has stayed the same."
      ],
      "prompts": [
        "What does the chalk line in the pottery room mark?",
        "How does Lea’s Friday order help close the gap she sees?",
        "What might happen if Lea ordered the same amount after every class?",
        "How would you design a similar rule for a shelf of clean cups?",
        "Under what conditions could the chalk line leave the next class short of clay?"
      ],
      "objective": "Explain how a balancing loop closes a gap"
    },
    {
      "title": "The last table at the fair",
      "body": "A school fair sold postcards made on the spot. At the first table, a team could print thirty cards an hour. At the second, two artists could colour twenty between them. At the last table, Noor could add a name to only ten. Every card needed all three steps. Soon a colourful pile grew at Noor’s elbow. A parent offered to bring a faster printer. Noor pointed to the pile and asked whether the parent could write neatly instead. With plenty of orders, a second person adding ten names an hour could double the number of finished cards. Then the artists would be working at their limit too.",
      "skills": "DM",
      "quiz": [
        [
          "How many cards could the two artists colour together in an hour?",
          "Twenty cards",
          "Ten",
          "Thirty printed cards"
        ],
        [
          "Why would a second person writing names help more than a faster printer?",
          "Adding names limits the number of finished cards",
          "Ink dries slowly",
          "The artists prefer working with parents"
        ]
      ],
      "notes": [
        "The two artists share a capacity of twenty cards an hour.",
        "Only ten cards an hour can pass the final table while the other tables can supply at least twice that number."
      ],
      "prompts": [
        "Which three steps does each postcard pass through at the fair?",
        "Why did the coloured cards pile up beside Noor?",
        "What would happen if three people could each write ten names an hour?",
        "Where would you look for a bottleneck in a busy café?",
        "Could the size of a queue alone identify the slowest step after a sudden rush?"
      ],
      "objective": "Identify the step that limits a process"
    },
    {
      "title": "The paper that was already coming",
      "body": "A small magazine needed forty packs of paper in reserve before its annual print run. On Monday the cupboard held ten. Mara ordered thirty packs, which would take three days to arrive. On Tuesday a different editor saw the same shortage and sent another order. On Wednesday a third editor did the same. No paper had been used. By Saturday, the cupboard and half the corridor held a hundred packs.\n\nEach editor had followed the rule on the cupboard door. The rule asked how much paper was missing. Mara added a second question in red pencil. How much of the missing paper had somebody already ordered? On the new sheet, an order stayed visible until its delivery moved the packs into the cupboard count.",
      "skills": "ID",
      "quiz": [
        [
          "What would the revised sheet have told Tuesday’s editor?",
          "The entire shortage was already covered",
          "The magazine needed fewer pages",
          "Monday’s supplier had cancelled the order"
        ],
        [
          "How long did an order take to reach the magazine office?",
          "Three days",
          "A full working week",
          "Until the next morning"
        ]
      ],
      "notes": [
        "Ten packs in storage and thirty on the way accounted for the target of forty.",
        "Monday’s order had a three-day delivery time, leaving the shortage visible on Tuesday and Wednesday."
      ],
      "prompts": [
        "How many packs did Mara order for the print run?",
        "Why did three reasonable decisions produce a crowded corridor?",
        "What mistake could arise if a delivery stayed on the order sheet after arriving?",
        "How could a shop track products in transit alongside those on its shelves?",
        "When would it be risky to treat an outstanding order as guaranteed supply?"
      ],
      "objective": "Account for delays before repeating a correction"
    },
    {
      "title": "The two-minute promise",
      "body": "The manager of a theatre promised a prize to the ticket clerk who kept the queue moving fastest. A clock beside each counter measured the time between opening a customer’s file and closing it. After a week, the winning clerk averaged just under two minutes.\n\nWhen the manager went to congratulate him, she noticed a line beside the cloakroom. The clerk had begun sending anyone who needed help choosing a seat to the cloakroom attendant. People often returned to the ticket queue after seeing the seating plan there. The clock began afresh on each visit. The prize had made short visits worthwhile, even when a family spent longer finding a seat. The manager decided to follow a few families from the entrance to the auditorium.",
      "skills": "VM",
      "quiz": [
        [
          "What does “afresh” mean when a family returns to the clerk?",
          "From zero",
          "From the previous time",
          "At a slower pace"
        ],
        [
          "What did the theatre’s timing system overlook?",
          "A family’s total wait across several visits",
          "The number of desks with working clocks",
          "The shortest visit at each ticket counter"
        ]
      ],
      "notes": [
        "The clock measures each visit separately, so earlier minutes disappear from the new reading.",
        "Each visit could be short while the same family waited in several queues."
      ],
      "prompts": [
        "When did the clock at the ticket counter start measuring time?",
        "Why could the winning clerk be quick while families were delayed?",
        "Which customers were most likely to spend extra time near the cloakroom?",
        "How could you measure the time needed to solve a customer’s whole problem?",
        "What other change could explain a longer wait near the cloakroom, and how would you check?"
      ],
      "objective": "Anticipate how a target can change behaviour"
    },
    {
      "title": "The spare chair in the band",
      "body": "An invitation to join the town band came with an unusual offer. After six months, each new player could teach a beginner. A successful class would supply the next group of tutors, allowing the band to run larger classes. For a time the number of players grew rapidly.\n\nThen a second pattern appeared. Every lesson took a chair in the rehearsal room. When the room filled up, tutors had to share their usual hour with another pair. Beginners received less practice and took longer to reach the point where they could teach. The very growth that had supplied tutors was reducing the time available to train them. The conductor asked the school for an empty classroom on Thursdays before sending out another round of invitations.",
      "skills": "IM",
      "quiz": [
        [
          "What might an extra classroom change first?",
          "The practice time each pair receives",
          "The length of the concert programme",
          "The number of experienced tutors already available"
        ],
        [
          "How did the two patterns in the band interact?",
          "Growth supplied tutors but strained rehearsal space",
          "Crowded lessons produced more tutors every month",
          "Fewer invitations made lessons shorter"
        ]
      ],
      "notes": [
        "More room lets existing pairs practise longer before any beginner completes training.",
        "New players could become tutors, yet they also competed for the space needed to learn."
      ],
      "prompts": [
        "What could a new band member do after six months?",
        "How did a larger class create the conditions for another larger class?",
        "Why might adding tutors alone leave beginners with little practice time?",
        "How would you plan a mentoring scheme if everyone shared one workshop?",
        "Which observation would weaken the conductor’s explanation for slow progress?"
      ],
      "objective": "Recognise two loops competing for the same resource"
    },
    {
      "title": "The parcel with three addresses",
      "body": "A parcel company began routing deliveries to neighbourhood shops whenever a resident missed the doorbell. Drivers finished their rounds earlier. In its first report, the company estimated the time saved by multiplying the minutes removed from each round by the number of vans.\n\nOne shopkeeper kept a different ledger. She recorded minutes spent finding parcels behind the counter and helping neighbours work out which shop held a particular box. A parcel might carry a home address, a printed shop address and a handwritten correction. A resident collecting it after work might visit two shops on foot.\n\nThe first report drew a boundary around the vans. The ledger extended that boundary to the shops. A resident asked whether either account included the journey home with a bulky parcel. Even an accurate estimate can change sign when the boundary moves.",
      "skills": "DI",
      "quiz": [
        [
          "Whose time did the company count in its first report?",
          "Drivers’ time",
          "Shopkeepers’ time behind the counter",
          "Residents’ time after work"
        ],
        [
          "Which result would justify saying that the new arrangement cost the neighbourhood time overall?",
          "Extra collection and shop time exceeded the drivers’ savings",
          "A few drivers completed longer routes than others",
          "Both shops stored the same number of boxes"
        ]
      ],
      "notes": [
        "The calculation used the minutes saved on van rounds.",
        "The added time must outweigh the savings when all three groups are counted together."
      ],
      "prompts": [
        "Which three addresses might appear on the parcel?",
        "How did the shopkeeper’s ledger change the scope of the company’s calculation?",
        "Why could two households on the same street experience very different costs?",
        "How would you measure the total time spent on a school’s online registration process?",
        "Whose interests might still be missing if all minutes in the neighbourhood were counted equally?"
      ],
      "objective": "Choose a boundary that includes displaced work"
    },
    {
      "title": "Which side of the fork?",
      "body": "The footpath to the lakeside concert split just beyond the station. Both branches ended at gates with identical ticket scanners. A steward at the east gate kept a magnificent slate, updated every minute, showing how much shorter the queue was at the west gate. By the time visitors saw it, the walk back uphill and down the other side would swallow most of the saving.\n\nOne evening a volunteer carried the slate uphill and asked the two gatekeepers to call out their counts over the radio. That fork in the path was a point of leverage. A single piece of information there could redirect hundreds of small decisions. The volunteer chalked up the time of each count, too. A long train could make even a beautifully written figure obsolete before the next update.",
      "skills": "VI",
      "quiz": [
        [
          "What does leverage mean at the fork?",
          "Power to influence a lot of choices",
          "The effort of lifting a slate",
          "Authority to set the admission price"
        ],
        [
          "Why might a visitor ignore a figure several minutes old?",
          "A crowd may have just arrived",
          "The walk uphill might take longer than the concert",
          "Both gates use the same kind of scanner"
        ]
      ],
      "notes": [
        "A change at the fork can alter the distribution of visitors across both gates.",
        "A sudden arrival can reverse the apparent advantage of one gate."
      ],
      "prompts": [
        "Where did the steward first display the figures?",
        "Why did the same figures matter more uphill?",
        "How might everyone following a slightly shorter queue create a new delay?",
        "Where would you put a sign about available seats in a busy dining hall?",
        "What evidence would justify adding a scanner even with the slate at the fork?"
      ],
      "objective": "Find where timely information can change a decision"
    },
    {
      "title": "A cupboard full of empty jars",
      "body": "A cooperative paid a deposit for each empty soup jar returned to its kitchen. After a proposal to double the deposit, someone pointed out that the kitchen could wash only ninety jars a day. If returns already exceeded that figure, a better collection rate might simply fill a cupboard.\n\nThe members chose two stalls with similar sales and return patterns. They drew lots to decide which would try the larger deposit. For a month they counted jars sold, returned and ready for filling at both stalls, keeping the batches separate. They also asked customers who left without buying what had put them off. An impressive return percentage could conceal the loss of regulars who could no longer afford to leave that much money tied up in a jar.",
      "skills": "DI",
      "quiz": [
        [
          "How did the members select the trial stall?",
          "By drawing lots",
          "By comparing cupboard space",
          "By asking regular customers to vote"
        ],
        [
          "Which finding would challenge a claim that the trial improved supply?",
          "The number of clean jars stayed flat",
          "Returns came in earlier",
          "Fewer jars were lost on the journey home"
        ]
      ],
      "notes": [
        "The members used chance to assign the larger deposit after identifying two similar stalls.",
        "The kitchen needs jars it can fill, so unchanged washing output would call the supply benefit into question."
      ],
      "prompts": [
        "How many jars could the kitchen wash each day?",
        "Why keep the two batches separate?",
        "What could make a return percentage rise even if fewer jars come back?",
        "How would you extend the trial to measure the effect on regular customers?",
        "What might happen after a month that would change your judgement of the deposit?"
      ],
      "objective": "Design a trial that detects costs elsewhere"
    },
    {
      "title": "The giant with two good knees",
      "body": "On my first morning at the island library a girl came in carrying a paper moon on a stick. One edge had gone soft in the rain. She asked if we had any giants. I took her to the picture books. She looked at me with the patience of a child who has already had a long morning with adults and said that she needed a giant with two good knees. Her grandfather was going to sit in the front row on Thursday, and he had made the knees himself.\n\nHer name was Duru. The giant belonged to one of twelve travelling shadow theatres that the library lent to schools on the smaller islands. Each theatre folded into a blue wooden case. There was a lamp in a padded pocket, a cotton screen, a bag of figures with moving joints and a little envelope of spare fasteners. A teacher could borrow a case for two weeks. The children supplied the voices and the weather. A baking tray made excellent thunder.\n\nDuru's teacher had booked a theatre a month earlier. The entry in our ledger had a neat green tick beside it. On the shelf behind my desk stood a single blue case bearing a slip of paper that said, in a handwriting I would soon know very well, “Sea still damp.” We spread the blue silk waves over the radiator. Inside the bag we found a fisherman, three sardines and a very fine octopus. There was no giant.\n\nI rang Feride, who ran the workshop down by the ferry steps. She had four cases in the shop, one with a giant whose knee was sticking. She would bring it up after lunch. While we waited, Duru and I drew twelve little squares on the back of a poster. Five cases were with schools. Four were at the workshop. One was drying beside us. That left two. I was reaching for the telephone when Duru asked me what a green tick meant.\n\nIt meant a teacher had promised to send a case home. Our booking clerk put it down as soon as the teacher rang and offered the theatre to the next school. On the far side of the harbour, in a shed with a roof the colour of mustard, two blue cases were waiting for the afternoon boat. Both had green ticks. One had been waiting since Monday, when a piano going to the hotel had taken up the last of the covered deck.\n\nThat Thursday I watched the giant kneel to drink from the sea. The old man in front of me gave a small, involuntary bow. Afterwards the head teacher asked whether we should raise money for six more theatres. She could get the parents to bake for a sale. It was a good offer, and I nearly said yes. Then I remembered the four cases at Feride's feet and asked if I could spend a week in the workshop first.\n\nEvery Friday afternoon the boat brought back a load of theatres. Feride could check two in a morning. She had only Monday and Tuesday mornings at the bench. For the rest of the week she drove the library van between villages. A loose fastener took a minute to replace, but it took nearly an hour to unfold the stage, fit the screen, work every joint against the light and pack the pieces in their proper pockets. A case with nothing wrong with it took almost as long as a broken one.\n\nIn the last four weeks nineteen cases had come off the boat. Feride had cleared sixteen. There had been one on the floor at the start, which accounted for the four I had seen. Six new cases would give us six easy loans. If each came home needing a turn on that same bench, the ease would last about as long as the first school play. I wrote the figures on the poster and pinned it above the kettle.\n\nThe booking clerk added a line of his own. When a teacher heard that another school had missed a performance, she often put in a second request for the following week, just in case. The spare dates made the calendar look fuller. As gaps disappeared, even teachers who had never lost a booking began asking for insurance. He showed me three requests in different handwriting, all for the same class of eleven children and a play about the wind.\n\nWe could remove the green ticks that very afternoon. I wanted to leave the spare bookings alone until we could offer something better in exchange. Feride turned my poster over. On the clean margin she drew the outline of a puppet on the inside of a case lid. What if every figure had a place of its own there? A child putting the pieces away after a performance could see what was missing while there was still time to look under the seats.\n\nWe fitted six lids with cloth loops and outlines, choosing the cases by drawing numbers from a cup. Schools receiving those cases got a paper strip with pictures of the joints to try before packing. A teacher could slip a red card under the handle if anything stuck. Feride insisted on testing every lamp and frame herself. For a month she also checked every puppet in both groups, measuring how often a case marked clear would have let a child down.\n\nThe first report looked wonderful. Five of the six fitted cases had returned complete on their first trip. Then a note arrived from a teacher on the smallest island. By the time she finished the new checks, the children who lived across the ridge had missed their bus. She had walked them home in the dark. Beneath her neat account of the journey she had drawn a pair of boots, the soles quite worn through.\n\nAt the next rehearsal we put the outline game into the final scene. When a character left the stage, the child playing it tried its joints and tucked it into bed. The audience sang a verse for each sleeper. It worked beautifully for the giant, rather less well for the sardines, who all went to bed at once. We made a single wide pocket for the fish. The children on the ridge caught their bus with seven minutes to spare.\n\nBy the end of the month Feride had caught one fault the children had missed. A loose wing looked perfectly sound until you held the bird above your head. She added a flight to the picture strip and kept the full check for birds. We agreed to another month with the fitted cases, this time timing the shorter workshop inspection and asking every school when its last child got home. A faster bench would be a poor bargain if it cost a family a walk across the island.\n\nMeanwhile the clerk divided the poster into spaces for cases at school, waiting for a boat, in the workshop and ready to travel. He moved a numbered pin on word from the person who actually received each case. Teachers could ring for a likely date or take a firm booking against a case already checked. When a spare date was released he offered it to the first school waiting. By the second month the play about the wind occupied a single square.\n\nOn the last Tuesday in June, Feride had three theatres ready by lunch. All three had the new lids. We resisted the temptation to pencil in three names for every morning from then on. One of those cases had been back to the same class twice that month. We knew how quickly children who knew the lullaby by heart could pack a theatre. How would strangers manage?\n\nOn the last Friday before the holidays, a storm kept the boat in harbour. For once we knew exactly how many theatres we could promise. Two. There were three schools on the telephone. The old ledger would have let us say yes to all three. I explained the crossing to the third teacher. She asked whether we could lend her a lamp and a sheet instead. Her class had been cutting shadows out of cereal boxes all winter.\n\nIn the spring the parents held their sale. The proceeds paid for a relief driver on Wednesday mornings for a term, giving Feride another morning at the bench. We kept counting cases and checking bus times. On the poster there was a new square for schools that wanted to make their own figures. Duru came in to draw its border. She had brought the moon again, carefully mended, and when she held it up to the window I could see the tiny stitches of light along its edge.",
      "skills": "IM",
      "quiz": [
        [
          "What made the booking problem feed on itself?",
          "Scarcity led to a rush for spare dates",
          "Longer plays delayed the return boat",
          "The workshop tested too many of the birds"
        ],
        [
          "Why does the narrator keep asking about bus times?",
          "To check the cost of faster returns for families",
          "To decide which school gets a theatre first",
          "To arrange a new ferry timetable"
        ]
      ],
      "notes": [
        "Extra reservations made the calendar look full, prompting more teachers to reserve spare dates.",
        "The missed bus reveals that a quicker workshop check can shift hours of work onto teachers and children."
      ],
      "prompts": [
        "How many cases did Feride clear in the first four weeks described?",
        "How did the pins change what the clerk could promise a teacher?",
        "Why might another six theatres have increased the queue at the workshop?",
        "How would you test the packing game with a school that has never tried it?",
        "What evidence would persuade you to fund more cases instead of another morning of workshop time?"
      ],
      "objective": "Trace how a change affects a whole system"
    }
  ],
  "tr": [
    {
      "title": "Kapının yanındaki şemsiyelik",
      "body": "Kütüphanenin girişindeki şemsiyelikte dokuz mavi şemsiye vardı. Yağmura yakalananlar birini ödünç alıp daha sonra geri getirebiliyordu. Pazartesi sabahı Ece, şemsiyeleri sayıp bir fotoğraf çekti. Akşam eve dönerken aynı yerden bir fotoğraf daha çekti. Yine dokuz şemsiye vardı. “Bugün pek iş çıkmamış,” dedi. Kütüphaneci gülümsedi. O gün altı kişi şemsiye almış, altı kişi de şemsiye getirmişti. Herhangi bir anda şemsiyelikte duran şemsiye sayısına stok denir. Bir gün içinde ödünç verilen şemsiye sayısı ise bir akışı gösterir. Ece bunu görmek için ödünç defterini açtı.",
      "skills": "DV",
      "quiz": [
        [
          "Pazartesi günü kaç kişi şemsiye almış?",
          "Altı",
          "Üç kişi",
          "Dokuz okurun tamamı"
        ],
        [
          "Kütüphane örneğinde “stok” sözü neyi anlatıyor?",
          "Belli bir anda şemsiyelikte duran şemsiye sayısını",
          "O gün gelenleri",
          "Hafta boyunca eve götürülen şemsiyeleri"
        ]
      ],
      "notes": [
        "Kütüphaneci o gün altı kişinin şemsiye aldığını ve altı kişinin de getirdiğini söylüyor.",
        "Stok, Ece’nin sayım yaptığı anda orada bulunan miktardır."
      ],
      "prompts": [
        "Kütüphanenin mavi şemsiyeleri nerede duruyordu?",
        "Hareketli bir günde iki fotoğrafta da dokuz şemsiye nasıl görünebilir?",
        "Ece öğle vakti de fotoğraf çekse ne görebilirdi?",
        "Ortak kullanılan bir kalem kutusundaki hareketi nasıl izlersin?",
        "İki fotoğrafın aynı olması, şemsiyeliğin gün içinde hiç boş kalmadığını gösterir mi?"
      ],
      "objective": "Stok ile akışı ayırt et"
    },
    {
      "title": "Masadaki kartpostallar",
      "body": "Ömer, radyoevine içi kartpostal dolu bir çantayla geldi. Radyoda her kart için bir istek parçası çalınıyordu. Masanın üzerinde sabahtan kalan yirmi kart vardı. Sunucu öğleden sonra on iki istek parçası çaldı. Her şarkının ardından o şarkıyı isteyen kişinin kartını çekmeceye kaldırdı. Ömer de çantasından çıkardığı sekiz yeni kartı masaya bıraktı. Onu gören arkadaşı şaşırdı. Sabah kendi elleriyle saydığı kartlar aklındaydı. Masaya yeni kartlar geldiği hâlde kart yığını nasıl küçülmüştü? Ömer çekmeceyi açıp arkadaşına on iki kartı gösterdi. “Bir de masadan kalkanları sayalım,” dedi.",
      "skills": "IM",
      "quiz": [
        [
          "Günün sonunda masada kaç istek kartı bekliyor?",
          "On altı",
          "Sekiz",
          "Yirmi yeni kart"
        ],
        [
          "Yeni kartlar gelmesine rağmen yığın neden küçüldü?",
          "Kaldırılan kart sayısı gelenlerden fazlaydı",
          "Sunucu her kart için iki şarkı çaldı",
          "Dinleyiciler başka radyoya geçti"
        ]
      ],
      "notes": [
        "Başlangıçtaki yirmi karttan on iki kart çıkarıp kalanlara sekiz eklersek on altı kart buluruz.",
        "Masanın üzerinden on iki kart kalkarken masaya sekiz kart eklendi."
      ],
      "prompts": [
        "Radyo sunucusu öğleden sonra kaç istek parçası çaldı?",
        "Yalnızca gelen kartları saymak bizi neden yanıltır?",
        "Yarın on kart gelir ve on istek çalınırsa yığın nasıl değişir?",
        "Okumadığın mesajların sayısındaki değişimi nasıl izlersin?",
        "Masada az kart kalması hangi durumda programın başarısı hakkında yanıltıcı olabilir?"
      ],
      "objective": "Biriken miktardaki değişimi iki akıştan hesapla"
    },
    {
      "title": "Pencerelerdeki nane",
      "body": "Başlangıçta yalnızca giriş katındaki pencerenin önünde bir saksı nane vardı. Bir komşu, suda köklendirip toprağa dikmek için bir dal istedi. Çok geçmeden iki pencerede nane görünmeye başladı. Eve dönerken saksıları görenler durup kendileri için de birer dal istiyordu. Her yeni saksı, sokaktan geçen birinin naneyi fark etme ihtimalini artırıyordu. Mahalledeki bahçıvanlar buna pekiştirici döngü diyordu. Nane daha çok pencerede göründükçe dal isteyenler artıyor, dal isteyenler arttıkça daha çok pencereye nane konuyordu. Sonbaharda güneş alan pencerelerin neredeyse hepsi dolmuştu. Bahçıvanların hâlâ verecek dalları vardı ama yeni bir saksıya yer bulabilen komşu pek azdı.",
      "skills": "MI",
      "quiz": [
        [
          "Nane örneğinde döngüyü ayakta tutan bağ hangisi?",
          "Her yeni saksının daha fazla komşuyu dal istemeye yöneltmesi",
          "Komşuların sırayla su vermesi",
          "Saksıların aynı pencereden ışık alması"
        ],
        [
          "Sonbaharda yayılma neden yavaşlayabilir?",
          "Güneşli yer azalır",
          "Komşular artık sokaktan geçmez",
          "Nane sadece ilkbahar aylarında kök verir"
        ]
      ],
      "notes": [
        "Görünen her saksı birinin dal istemesine, o dal da yeni bir saksının ortaya çıkmasına yol açabilir.",
        "Yeni saksılar için uygun pencereler tükenmek üzeredir."
      ],
      "prompts": [
        "Komşular istedikleri nane dalını önce ne yapıyorlardı?",
        "Naneli bir pencere başka bir pencerede nane yetişmesine nasıl katkı sağlıyor?",
        "Herkes saksısını arka odaya taşısa dal isteyenlerin sayısı nasıl değişebilir?",
        "Öğrenci resimlerini sergileyerek başka öğrencileri resim yapmaya nasıl özendirirsin?",
        "Saksıları görmenin etkisiyle bir bahçe kursunun etkisini ayırmak için hangi bilgilere ihtiyaç duyarsın?"
      ],
      "objective": "Bir mahallede pekiştirici döngünün izini sür"
    },
    {
      "title": "Kil kutusundaki tebeşir çizgisi",
      "body": "Seramik atölyesinde tahta bir kutu vardı. İç yüzündeki tebeşir çizgisi, sınıfın elinin altında ne kadar kil bulunmasını istediğini gösteriyordu. Leyla her cuma kilin çizginin ne kadar altında kaldığına bakardı. Açık büyükse pazartesiye çok kil söylerdi. Küçükse az söylerdi. Bir hafta ders iptal oldu. Kil çizgi hizasında kaldığı için Leyla o cuma sipariş vermedi. Burada açığın büyüklüğü, onu kapatacak işlemin boyutunu belirliyor. Buna dengeleyici döngü denir. Öğrenciler her hafta farklı miktarlarda kil kullansa da pazartesi sabahları kutuda ders için yeterli kil bulunuyordu.",
      "skills": "VI",
      "quiz": [
        [
          "Leyla’nın sipariş hesabında “açık” sözü neyi karşılıyor?",
          "Kutuda eksik kalan kil miktarını",
          "İki ders arasındaki süreyi",
          "Kutunun yanındaki boş rafı"
        ],
        [
          "Öğretmen çizgiyi yukarı çekse ve kil eski çizginin hizasında kalsa Leyla ne yapar?",
          "Kil sipariş eder",
          "Gelecek teslimatı iptal eder",
          "Eldeki kili geri gönderir"
        ]
      ],
      "notes": [
        "Leyla tebeşir çizgisini kullanarak elindeki kil ile hedeflenen miktar arasındaki farkı ölçüyor.",
        "Hedef yükselince kutudaki miktar aynı kalsa da bir açık oluşur."
      ],
      "prompts": [
        "Seramik atölyesinin kutusundaki çizgi neyi gösteriyor?",
        "Leyla’nın cuma günü verdiği sipariş gördüğü açığı nasıl kapatıyor?",
        "Leyla her dersten sonra aynı miktarda kil isteseydi ne olabilirdi?",
        "Temiz bardakların konduğu bir raf için benzer bir kuralı nasıl kurarsın?",
        "Hangi koşullarda tebeşir çizgisine göre verilen sipariş derse yetmeyebilir?"
      ],
      "objective": "Dengeleyici bir döngünün açığı nasıl kapattığını açıkla"
    },
    {
      "title": "Şenlikteki son masa",
      "body": "Okul şenliğinde ziyaretçilere özel kartpostallar hazırlanıyordu. İlk masadaki ekip saatte otuz kart basabiliyordu. İkinci masadaki iki ressam birlikte saatte yirmi kart boyayabiliyordu. Son masada ise Nur saatte ancak on karta isim yazabiliyordu. Her kartın üç masadan da geçmesi gerekiyordu. Çok geçmeden Nur’un dirseğinin dibinde rengârenk bir yığın belirdi. Bir veli daha hızlı bir yazıcı getirmeyi önerdi. Nur yığını gösterip velinin el yazısının güzel olup olmadığını sordu. Yeterince sipariş varsa saatte on isim yazabilen ikinci bir kişi, tamamlanan kart sayısını iki katına çıkarabilirdi. O zaman ressamlar da yetişebilecekleri en yüksek sayıya ulaşacaktı.",
      "skills": "DM",
      "quiz": [
        [
          "İkinci masadaki iki ressam bir saatte toplam kaç kart boyayabiliyordu?",
          "Yirmi kart",
          "On",
          "Otuz basılı kart"
        ],
        [
          "İsim yazacak ikinci bir kişi neden hızlı bir yazıcıdan daha çok işe yarar?",
          "Tamamlanan kart sayısını isim yazma işi sınırlıyor",
          "Mürekkep geç kuruyor",
          "Ressamlar velilerle çalışmayı tercih ediyor"
        ]
      ],
      "notes": [
        "İki ressamın bir saatte birlikte boyayabildiği kart sayısı yirmidir.",
        "İlk iki masa saatte en az yirmi kartı işleyebilirken son masadan yalnızca on kart çıkabiliyor."
      ],
      "prompts": [
        "Şenlikteki kartpostallar hangi üç işlemden geçiyor?",
        "Boyanmış kartlar neden Nur’un yanında birikti?",
        "Üç kişi saatte onar isim yazabilse hangi masanın hızı belirleyici olur?",
        "Kalabalık bir kafede darboğazı bulmak için önce nereye bakarsın?",
        "Ani bir kalabalıktan sonra yalnızca kuyruk uzunluğuna bakarak en yavaş aşamayı bulabilir misin?"
      ],
      "objective": "Bir sürecin hızını sınırlayan adımı bul"
    },
    {
      "title": "Yoldaki kâğıtlar",
      "body": "Küçük bir derginin yıllık özel sayısının baskısı yaklaşmıştı. Ekip baskı öncesinde kırk paket kâğıdı hazır bulundurmak istiyordu. Pazartesi sabahı dolapta on paket vardı. Meral otuz paket sipariş etti. Kâğıtlar üç gün sonra gelecekti. Salı günü nöbeti devralan editör aynı eksiği gördü ve otuz paket daha istedi. Çarşamba günü üçüncü editör de aynısını yaptı. Bu sırada tek yaprak bile kullanılmamıştı. Cumartesi günü dolapla koridorun yarısını yüz paket kâğıt dolduruyordu.\n\nÜç editör de dolabın kapağındaki kurala uymuştu. Kural, kaç paket eksik olduğunu soruyordu. Meral kırmızı kalemle ikinci bir soru ekledi. Eksik paketlerin kaçı zaten sipariş edildi? Yeni çizelgede her sipariş, kâğıtlar teslim alınıp dolaptaki sayıya eklenene kadar görünür kalacaktı.",
      "skills": "ID",
      "quiz": [
        [
          "Yeni çizelge salı günkü editöre neyi gösterirdi?",
          "Siparişin eksiğin tamamını karşılayacağını",
          "Derginin sayfa sayısının azaldığını",
          "Pazartesi verilen siparişin iptal edildiğini"
        ],
        [
          "Sipariş verilen kâğıtlar dergiye kaç günde ulaşıyordu?",
          "Üç günde",
          "Bir iş haftasında",
          "Ertesi sabah erkenden"
        ]
      ],
      "notes": [
        "Dolaptaki on paketle yoldaki otuz paket toplam kırk paketlik hedefi karşılıyordu.",
        "Teslimat üç gün sürdüğü için pazartesi görülen eksik salı ve çarşamba da dolapta görünüyordu."
      ],
      "prompts": [
        "Meral baskı için kaç paket kâğıt sipariş etti?",
        "Üç makul karar nasıl olup da koridoru doldurdu?",
        "Teslim alınan paketler sipariş çizelgesinde kalırsa nasıl bir hata doğar?",
        "Bir dükkânda yoldaki ürünlerle raftakileri birlikte nasıl izlersin?",
        "Hangi durumda yoldaki siparişi kesin gelecek saymak sakıncalı olabilir?"
      ],
      "objective": "Aynı açığı kapatmadan önce gecikmeyi hesaba kat"
    },
    {
      "title": "İki dakika sözü",
      "body": "Bir tiyatronun müdürü, kuyruğu en hızlı ilerleten gişe görevlisine ödül vereceğini duyurdu. Her gişenin yanında bir sayaç vardı. Görevli, müşterinin kaydını açınca süre başlıyor, kaydı kapatınca duruyordu. Bir haftanın sonunda ödülü kazanan görevlinin ortalama işlem süresi iki dakikanın biraz altındaydı.\n\nMüdür onu kutlamaya gittiğinde vestiyerin önünde bir kuyruk fark etti. Görevli, koltuk seçerken yardım isteyenleri vestiyerdeki arkadaşına yönlendirmeye başlamıştı. Seyirciler oradaki oturma planını inceledikten sonra çoğu kez yeniden gişe kuyruğuna giriyordu. Her gelişlerinde sayaç sıfırdan başlıyordu. Bir ailenin koltuk bulması daha uzun sürse bile kısa işlemler ödül getiriyordu. Müdür birkaç aileyi binaya girdikleri andan salona ulaşana kadar izlemeye karar verdi.",
      "skills": "VM",
      "quiz": [
        [
          "Sayacın “sıfırdan başlaması” ne anlama geliyor?",
          "Yeni süre tutulmasına",
          "Önceki sürenin üzerine eklenmesine",
          "İşlem süresinin ikiye bölünmesine"
        ],
        [
          "Tiyatrodaki ölçüm hangi süreyi gözden kaçırdı?",
          "Bir ailenin birkaç kuyrukta geçirdiği toplam süreyi",
          "Sayaçların çalışmadığı günlerdeki bekleme sürelerini",
          "Her gişedeki en kısa işlemin süresini"
        ]
      ],
      "notes": [
        "Sayaç her gelişte yeni bir ölçüm yaptığı için önceki dakikalar sonraki ölçüme yansımıyor.",
        "Bir aile kısa işlemler arasında yeniden kuyruğa girdiğinde toplam bekleyişi uzayabilir."
      ],
      "prompts": [
        "Gişedeki sayaç hangi anda çalışmaya başlıyordu?",
        "Ödülü kazanan görevli hızlı çalışırken aileler nasıl gecikebiliyordu?",
        "Vestiyerde en çok hangi seyircilerin vakit kaybetmesi beklenir?",
        "Bir müşterinin sorununun baştan sona çözülme süresini nasıl ölçersin?",
        "Vestiyerde bekleyişin uzamasını başka ne açıklayabilir ve bunu nasıl sınarsın?"
      ],
      "objective": "Bir hedefin davranışı nasıl değiştirebileceğini öngör"
    },
    {
      "title": "Bandodaki boş sandalye",
      "body": "Kasaba bandosunun duyurusunda ilginç bir teklif vardı. Bandoya yeni katılan her müzisyen altı ay sonra bir acemiye ders verebilecekti. Bir sınıf başarıyla yetiştiğinde bir sonraki dönemin eğitmenleri de hazır olacaktı. Böylece daha kalabalık sınıflar açılabilecekti. Bir süre müzisyen sayısı hızla arttı.\n\nArdından ikinci bir gelişme yaşandı. Her yeni öğrenci için prova odasında bir sandalye gerekiyordu. Oda dolunca her eğitmen kendi ders saatini başka bir eğitmen ve öğrencisiyle paylaşmaya başladı. Acemiler daha az alıştırma yapıyor, ders verebilecek düzeye gelmeleri daha uzun sürüyordu. Bandoya eğitmen kazandıran büyüme, yeni eğitmenlerin yetişmesi için ayrılan süreyi kısaltıyordu. Şef yeni bir çağrı yapmadan önce okul müdürüne perşembe günleri kullanabilecekleri boş bir sınıf olup olmadığını sordu.",
      "skills": "IM",
      "quiz": [
        [
          "Yeni bir sınıf açılması ilk olarak neyi değiştirebilir?",
          "Her ikilinin alıştırma süresini",
          "Konser programının toplam uzunluğunu",
          "O sırada görev yapan deneyimli eğitmen sayısını"
        ],
        [
          "Bandodaki iki gelişme birbirini nasıl etkiledi?",
          "Büyüme eğitmen kazandırdı ama prova odası dar geldi",
          "Kalabalık dersler her ay daha fazla eğitmen yetiştirdi",
          "Çağrıların azalması dersleri kısalttı"
        ]
      ],
      "notes": [
        "Yeni eğitmenler yetişmeden önce bile mevcut ikililer daha uzun süre çalışabilir.",
        "Yeni gelenler eğitmen olabilecekleri gibi yetişmek için aynı odada yer de istiyorlardı."
      ],
      "prompts": [
        "Bandoya giren bir müzisyen altı ay sonra ne yapabilecekti?",
        "Kalabalık bir sınıf daha kalabalık bir sınıfın açılmasını nasıl sağlayabilir?",
        "Yalnızca eğitmen eklemek acemilerin çalışma süresini neden artırmayabilir?",
        "Herkesin tek atölyeyi kullandığı bir çıraklık düzenini nasıl kurarsın?",
        "Hangi gözlem şefin yavaş ilerlemeye getirdiği açıklamayı zayıflatır?"
      ],
      "objective": "Aynı kaynağı kullanan iki döngüyü tanı"
    },
    {
      "title": "Üç adresli paket",
      "body": "Bir kargo şirketi kapıyı açan olmayınca paketleri mahalledeki dükkânlara bırakmaya başladı. Sürücüler dağıtımlarını daha erken bitiriyordu. Şirket ilk raporunda, her dağıtım turunda kazanılan dakikaları araç sayısıyla çarparak ne kadar zaman kazanıldığını hesapladı.\n\nBakkalın ise başka bir defteri vardı. Tezgâhın arkasında paket ararken ve komşularına hangi kutunun hangi dükkânda olduğunu anlatırken geçen dakikaları yazıyordu. Bazen tek bir paketin üzerinde ev adresi, basılı bir dükkân adresi ve elle yazılmış bir düzeltme bulunuyordu. İş çıkışı paketini almak isteyen biri iki dükkânı da yürüyerek dolaşabiliyordu.\n\nŞirket hesabın sınırını araçların çevresine çizmişti. Bakkal bu sınırı dükkânlara kadar genişletti. Bir komşu, koca bir kutuyla eve yürüdüğü sürenin hangi hesaba girdiğini sordu. Sınır değişince doğru yapılmış bir hesabın bile sonucu kazançtan kayba dönebilirdi.",
      "skills": "DI",
      "quiz": [
        [
          "İlk raporda kimlerin zamanı hesaba katılmıştı?",
          "Sürücülerin",
          "Tezgâh arkasındaki esnafın",
          "İşten dönen mahalle sakinlerinin"
        ],
        [
          "Yeni düzenin mahalleye toplamda zaman kaybettirdiğini hangi sonuç gösterir?",
          "Esnafla alıcıların ek süresinin sürücülerin kazandığı süreyi aşması",
          "Bazı sürücülerin daha uzun yollardan gitmesi",
          "İki dükkânda eşit sayıda kutu birikmesi"
        ]
      ],
      "notes": [
        "Şirketin hesabı araçların dağıtım turunda kazandığı dakikalara dayanıyordu.",
        "Üç grup birlikte ele alındığında kaybedilen zaman kazanılandan fazlaysa toplam süre artar."
      ],
      "prompts": [
        "Pakette hangi üç adres bilgisi bulunabiliyordu?",
        "Bakkalın defteri şirketin hesabının kapsamını nasıl değiştirdi?",
        "Aynı sokaktaki iki ailenin paket toplama zahmeti neden çok farklı olabilir?",
        "Bir okulun çevrim içi kayıt işlemlerinde harcanan toplam zamanı nasıl ölçersin?",
        "Mahallede herkesin bir dakikasına aynı değeri verirsen kimlerin yaşadığı güçlüğü gözden kaçırabilirsin?"
      ],
      "objective": "İşin devredildiği kişileri de hesaba kat"
    },
    {
      "title": "Yol ayrımındaki tahta",
      "body": "İstasyondan göl kıyısındaki konser alanına inen patika ikiye ayrılıyordu. İki kolun sonunda da aynı tür bilet okuyucular vardı. Doğu kapısındaki görevli kocaman bir kara tahtaya batı kapısındaki kuyruğun ne kadar kısa olduğunu güzel bir yazıyla yazıyor, rakamları her dakika yeniliyordu. Ne var ki tahtayı gören birinin öbür kapıya geçmek için yokuşu çıkıp yeniden inmesi, kazanacağı sürenin çoğunu götürüyordu.\n\nBir akşam bir gönüllü tahtayı tepeye taşıdı. İki kapıdaki görevlilerden de sayıları telsizle bildirmelerini istedi. Yol ayrımı bir kaldıraç noktasıydı. Burada verilen tek bir bilgi yüzlerce kişinin kararını etkileyebilirdi. Gönüllü her sayının yanına sayım saatini de yazdı. Uzun bir yolcu treni istasyona girdiğinde, özenle yazılmış son rakam bile daha yenisi gelmeden geçerliliğini yitirebilirdi.",
      "skills": "VI",
      "quiz": [
        [
          "Metinde kaldıraç noktası ne anlama geliyor?",
          "Küçük bir değişikliğin geniş etki yaratabildiği yer",
          "Tahtayı yukarı taşımanın en güç olduğu geçit",
          "Bilet ücretini belirleme yetkisi olan gişe"
        ],
        [
          "Bir yolcu birkaç dakika önce yazılmış sayıya neden güvenmeyebilir?",
          "Kalabalık bir grup yeni gelmiş olabilir",
          "Yokuşu geri çıkmak konserden uzun sürebilir",
          "İki kapıda da aynı tür okuyucu vardır"
        ]
      ],
      "notes": [
        "Tahtanın yerini değiştirmek iki kapı arasındaki ziyaretçi dağılımını etkileyebilir.",
        "Yeni bir trenin yolcuları kısa görünen kuyruğu birden uzatabilir."
      ],
      "prompts": [
        "Görevli ilk başta sayıları nerede gösteriyordu?",
        "Aynı sayılar tepede neden daha işe yaradı?",
        "Herkes biraz daha kısa görünen kuyruğa giderse nasıl bir gecikme doğabilir?",
        "Kalabalık bir yemekhanede boş masaları gösteren levhayı nereye koyardın?",
        "Tahta yol ayrımındayken bile yeni bir okuyucu gerektiğini hangi bulgular gösterir?"
      ],
      "objective": "Bilginin hangi noktada kararı değiştirebildiğini bul"
    },
    {
      "title": "Boş kavanozlarla dolu bir dolap",
      "body": "Bir kooperatif, çorba sattığı kavanozlar mutfağa geri getirildiğinde depozitoyu iade ediyordu. Depozitonun iki katına çıkarılması önerilince üyelerden biri mutfakta günde ancak doksan kavanoz yıkanabildiğini hatırlattı. İadeler zaten bu sayıyı aşıyorsa daha çok kavanoz toplamanın tek sonucu bir dolap dolusu kirli kavanoz olabilirdi.\n\nÜyeler satış ve iade düzenleri birbirine benzeyen iki tezgâh seçti. Yüksek depozitonun hangisinde deneneceğini kurayla belirlediler. Bir ay boyunca iki tezgâhın kavanozlarını ayrı tutarak her birinde kaç kavanoz satıldığını, kaçının döndüğünü ve kaçının yeniden doldurulmaya hazır olduğunu kaydettiler. Çorba almadan gidenlere de neden vazgeçtiklerini sordular. İlk bakışta çok başarılı görünen bir iade oranı, parasının o kadarını bir kavanoza bağlayacak gücü kalmayan eski müşterilerin artık uğramadığını gizleyebilirdi.",
      "skills": "DI",
      "quiz": [
        [
          "Üyeler denemenin yapılacağı tezgâhı nasıl belirledi?",
          "Kura çekerek",
          "Dolapların hacmini karşılaştırarak",
          "Sürekli müşterilerin oyuna başvurarak"
        ],
        [
          "Hangi bulgu denemenin kavanoz ihtiyacını daha iyi karşıladığı iddiasını zayıflatır?",
          "Temiz kavanoz sayısının aynı kalması",
          "İadelerin daha erken yapılması",
          "Eve dönerken daha az kavanoz kaybolması"
        ]
      ],
      "notes": [
        "Üyeler birbirine benzer iki tezgâh bulduktan sonra seçimi şansa bıraktı.",
        "Mutfağın yeniden doldurabileceği kavanozlara ihtiyacı var ve yıkanan sayı değişmiyorsa sağlanan yarar kuşkuludur."
      ],
      "prompts": [
        "Mutfakta bir günde kaç kavanoz yıkanabiliyordu?",
        "İki tezgâhın kavanozları neden ayrı tutuldu?",
        "Daha az kavanoz geri geldiği hâlde iade oranı nasıl artabilir?",
        "Düzenli müşteriler üzerindeki etkiyi ölçmek için denemeye ne eklerdin?",
        "İlk ayın ardından yaşanacak hangi gelişme depozito hakkındaki kararını değiştirirdi?"
      ],
      "objective": "Yan etkileri de gösterecek bir deneme tasarla"
    },
    {
      "title": "İki dizi de sağlam bir dev",
      "body": "Ada kütüphanesindeki ilk sabahımda elinde bir çubuğa takılı kâğıttan ayla küçük bir kız içeri girdi. Ayın bir yanı yağmurda yumuşamış, hafifçe aşağı sarkmıştı. Kız, elinizde hiç dev var mı, diye sordu. Onu resimli kitapların bulunduğu rafa götürdüm. Daha sabahın bu saatinde bir sürü yetişkine derdini anlatmak zorunda kalmış çocuklara özgü bir sabırla yüzüme baktı. İki dizi de sağlam bir dev aradığını söyledi. Perşembe günü dedesi en ön sırada oturacakmış. Devin dizlerini de vaktiyle dedesi kendi elleriyle yapmış.\n\nKızın adı Duru'ydu. Aradığı dev, kütüphanenin çevredeki küçük adaların okullarına ödünç verdiği on iki gezici gölge tiyatrosundan birine aitti. Her tiyatronun katlanıp içine yerleştirildiği mavi ahşap bir bavulu vardı. Bavulun içindeki yumuşak astarlı cebe bir lamba konurdu. Yanında pamuklu bir perde, eklem yerlerinden oynayan kuklalarla dolu bir torba ve yedek bağlantı parçalarının durduğu ufak bir zarf bulunurdu. Öğretmenler bavulları iki haftaya kadar ödünç alabiliyordu. Sesleri çıkarma ve sahnede havanın nasıl olacağına karar verme işi çocuklara kalıyordu. Mesela bir fırın tepsisiyle pek güzel gök gürültüsü çıkarabiliyorlardı.\n\nDuru'nun öğretmeni bir ay önce bir tiyatro ayırtmıştı. Defterimizde, adının yazılı olduğu satırın hemen yanında özenle çizilmiş yeşil bir onay işareti vardı. Masamın arkasındaki uzun rafta ise bir tek mavi bavul duruyordu. Sapına iliştirilen kâğıda, çok geçmeden nerede görsem tanıyacağım bir el yazısıyla “Deniz hâlâ nemli” diye bir not düşülmüştü. Duru'yla birlikte mavi ipekten dalgaları çıkarıp kaloriferin üstüne yaydık. Torbadan bir balıkçı, üç sardalya ve pek gösterişli bir ahtapot çıktı. Dibine kadar baktık. Dev yoktu.\n\nVapur iskelesinin merdivenleri dibindeki atölyeyi işleten Feride'yi aradım. Önünde dört bavul durduğunu, birinde dizi takılan bir dev bulunduğunu söyledi. Öğle yemeğinden sonra onu alıp yukarı çıkacaktı. Beklerken Duru'yla eski bir afişin arkasına on iki küçük kare çizdik. Beş bavul çeşitli okullardaydı. Dördü atölyede sıranın kendilerine gelmesini bekliyordu. Biri de bizim yanımızda kurumaktaydı. Duru boş kalan iki kareyi parmağıyla gösterdi. Öteki bavulların peşine düşmek için yeniden telefona uzanıyordum ki defterdeki yeşil işaretlerin ne anlama geldiğini sordu.\n\nYeşil işaret, öğretmenin bavulu geri göndereceğine söz verdiği anlamına geliyordu. Ödünç verme işlerine bakan arkadaşımız, öğretmen telefon eder etmez o işareti koyuyor, ardından sıradaki okula artık bir tiyatro verebileceğimizi söylüyordu. Limanın karşı kıyısında, hardal sarısı çatılı bir kulübede iki mavi bavul öğleden sonraki vapuru beklemekteydi. Defterde ikisinin de karşısında yeşil işaret vardı. Üstelik biri pazartesiden beri oradaydı. O gün otele taşınan bir piyano, güvertenin üstü kapalı bölümünde kalan son boş yere yerleştirilmiş, bavul da iskelede kalmıştı.\n\nPerşembe günü gösteriyi izlemeye gittim. Dev eğilip denizden su içmek için diz çöktüğünde önümde oturan yaşlı adam da elinde olmadan hafifçe öne eğildi. Oyun bitince okul müdürü beni bir kenara çekti. Altı tiyatro daha yaptırmak için para toplasak nasıl olurdu? Velilerden börek ve kurabiye yapmalarını isteyebilir, okul bahçesinde bir kermes düzenleyebilirdi. Teklif hoşuma gitti. Tam kabul edecekken Feride'nin ayaklarının dibinde duran dört bavul gözümün önüne geldi. Kararımı vermeden önce atölyede bir hafta geçirebilir miyim, diye sordum.\n\nHer cuma öğleden sonra vapurdan bir yığın bavul iniyordu. Feride sabahtan öğleye kadar tezgâhında iki bavula bakabiliyordu. Tezgâhın başına da ancak pazartesi ve salı sabahları oturabiliyordu. Haftanın geri kalanında gezici kütüphanenin minibüsüyle köy köy dolaşıyordu. Gevşemiş bir bağlantı parçasını değiştirmesi bir dakika sürüyordu. Ama sahneyi açmak, perdeyi germek, ışığa tutulan her kuklanın kolunu bacağını tek tek oynatmak, sonra da bütün parçaları toplayıp kendi ceplerine yerleştirmek bir saate yakın zaman alıyordu. Sapasağlam gelen bavul da neredeyse içi kırık kuklalarla dolu bir bavul kadar oyalıyordu onu.\n\nSon dört haftada vapurdan on dokuz bavul inmişti. Feride aynı sürede on altısını elden geçirip yola çıkmaya hazır hâle getirmişti. Dört haftanın başında yerde zaten bir bavul varmış. İlk gün gördüğüm dört bavulun hesabı böylece ortaya çıkıyordu. Altı yeni bavul yaptırsak ilk altı okula hiç güçlük çekmeden birer tiyatro verebilirdik. Gelgelelim bu bavulların hepsi dönüşte aynı tezgâhın önünde bekleyecekse rahatımız aşağı yukarı ilk oyunlar sahnelenene kadar sürecekti. Rakamları afişin arkasına yazıp afişi çaydanlığın üstündeki duvara astım.\n\nÖdünç verme işlerine bakan arkadaşımız afişe bir satır da kendisi ekledi. Başka bir okulun oyununu zamanında sahneleyemediğini duyan bir öğretmen, işi sağlama almak için genellikle ertesi haftaya da bir bavul ayırtıyordu. Yedek tarihler takvimi olduğundan daha dolu gösteriyordu. Boş günler azaldıkça o güne kadar bir kez olsun bavulsuz kalmamış öğretmenler bile ikinci bir tarih istemeye başlıyordu. Arkadaşımız çekmecesinden üç ayrı el yazısıyla doldurulmuş üç başvuru çıkardı. Üçü de on bir kişilik aynı sınıfın rüzgârı konu alan oyunu içindi.\n\nYeşil işaretleri daha o öğleden sonra defterden silebilirdik. Ama öğretmenlere karşılığında daha iyi bir şey sunabilene kadar yedek tarihlere dokunmak istemiyordum. Feride afişi duvardan indirip çevirdi. Kenarda kalan boşluğa bir bavul kapağı çizdi. Kapağın iç yüzüne de bir kuklanın dış hatlarını işledi. Her kuklanın kapakta kendine ait böyle bir yeri olsa nasıl olurdu acaba? Gösteriden sonra kuklaları kaldıran bir çocuk, henüz seyircilerin oturduğu sıraların altına bakacak vakti varken eksik parçanın hangisi olduğunu bir bakışta anlayabilirdi.\n\nBir fincana numaralar atıp kura çektik. Kurada çıkan altı bavulun kapaklarına kuklaların şekillerini çizdik, onları yerinde tutacak kumaş şeritler diktik. Bu bavulları alan sınıflara hangi eklemleri nasıl oynatacaklarını resimlerle gösteren birer kâğıt da verdik. Bir yerde takılma olursa öğretmen bavulun sapına kırmızı bir kart iliştirecekti. Feride bütün lambaları ve sahne çerçevelerini eskisi gibi kendi eliyle denemekte ısrar etti. Bir ay boyunca iki gruptaki kuklaların da hepsini gözden geçirdi. Sorunsuz görünen bir bavulu doğrudan sıradaki okula göndersek çocukların kaç kez hayal kırıklığına uğrayacağını öğrenmek istiyordu.\n\nİlk sonuçlara bakılırsa işler pek güzel gidiyordu. Kapaklarına şekil çizdiğimiz altı bavuldan beşi ilk yolculuğundan tek parçası bile eksilmeden dönmüştü. Derken en küçük adadaki okuldan kısa bir mektup geldi. Öğretmen, gösteri bitiminde son kuklanın eklemlerini deneyip bavulu kapattığında sırtın öbür yanında oturan çocuklar çoktan okul servisini kaçırmış. Hava karardıktan sonra çocukları yürüyerek evlerine kadar götürmek zorunda kalmış. Mektupta o akşam yürüdükleri yolu inci gibi yazısıyla bir bir anlatmıştı. En alta da tabanları boydan boya aşınmış bir çift çizme çizmişti.\n\nBir sonraki provada kuklaları yerlerine koyma oyununu son sahneye kattık. Sahneden çıkan her kuklanın eklemlerini onu oynatan çocuk deniyor, sonra da kuklasını yatağına yatırıyordu. Seyirciler uykuya dalan her kukla için ninninin bir kıtasını söylüyordu. Dev için pek güzel işleyen bu düzen, üçü birden aynı anda uykuya dalan sardalyalar yüzünden biraz aksadı. Biz de balıklara tek bir geniş cep diktik. O akşam sırtın öte yanında oturan çocuklar servis durağına vardıklarında aracın kalkmasına daha yedi dakika vardı.\n\nAyın sonunda Feride çocukların gözünden kaçan bir arıza bulmuştu. Bir kuşun kanadı gevşemişti ama kuşu başınızın üstüne kaldırana kadar kanatta en ufak bir sorun görünmüyordu. Feride resimli kâğıda bir de uçuş resmi ekledi. Kuşları yine baştan sona kendisi deneyecekti. Yeni kapaklı bavulları bir ay daha izlemeye karar verdik. Bu kez atölyedeki kısaltılmış denetimin ne kadar sürdüğünü ölçecek, her okula son çocuğun saat kaçta eve vardığını da soracaktık. Tezgâhın başında kazanacağımız birkaç dakika uğruna bir aileye adanın bir ucundan öbür ucuna yol yürütmeye değmezdi.\n\nBu arada arkadaşımız afişi bölmelere ayırdı. Okuldaki bavulların, vapur bekleyenlerin, atölyedekilerin ve yola çıkmaya hazır olanların ayrı birer bölmesi vardı. Bir bavulu fiilen teslim alan kişiden haber gelince arkadaşımız o bavulun numaralı iğnesini yeni yerine taşıyordu. Öğretmenler telefon edip tahmini bir tarih öğrenebiliyor, denetimi tamamlanan bir bavul varsa o gün için kesin söz alabiliyordu. Yedek bir tarih boşalır boşalmaz arkadaşımız bekleme listesinin başındaki okulu arıyordu. İkinci ayın sonunda rüzgârı anlatan oyun takvimde tek bir kareye sığmıştı.\n\nO ayın son salı sabahı çay koymaya gittiğimde tezgâhın yanında üç bavulun hazır beklediğini gördüm. Üçü de yeni kapaklıydı. Feride ilk defa bir sabahta üç bavul yetiştirmişti. Yine de hemen ertesi haftanın takvimine üçer isim yazmayacaktık. Bir dahaki vapurdan inecek bavulların kaçında eski kapak, kaçında kırmızı kart bulunacağını bilmiyorduk. Üstelik kapaklarını değiştirdiğimiz bavullardan biri bütün ay aynı okula iki kez gitmişti. Ninniyi ezbere bilen bir sınıfın oyunu ne kadar çabuk toparladığını görmüştük. Bakalım başka çocuklarla da aynı sonucu alacak mıydık?\n\nTatilden önceki son cuma günü fırtına çıktı ve vapur limandan ayrılamadı. Bu kez kaç okula söz verebileceğimizi tam olarak biliyorduk. İki bavulumuz hazırdı. Telefon eden okul sayısı ise üçtü. Eski deftere kalsa üçüncü öğretmene de olur diyecektik. Ona denizin durumunu anlattım. Biraz düşündükten sonra hiç olmazsa bir lamba ve bir çarşaf ödünç alıp alamayacağını sordu. Meğer sınıfındaki çocuklar bütün kış boş kahvaltılık gevrek kutularından gölge oyununda oynatacakları şekiller kesmişler.\n\nİlkbaharda veliler kermesi düzenledi. Toplanan parayla bir dönem boyunca çarşamba sabahları minibüsü kullanacak bir sürücü tuttuk. Böylece Feride haftada bir sabah daha tezgâhın başına geçebildi. Biz bavulları saymayı ve çocukların servis saatlerini izlemeyi sürdürdük. Afişe kendi kuklalarını yapmak isteyen okullar için yeni bir kare ekledik. Karenin kenar süslerini çizmeye Duru geldi. Yanında o eski ayı da getirmişti. Islanan yerini büyük bir özenle onarmıştı. Pencereye doğru kaldırdığında ayın kenarı boyunca uzanan küçücük ışık dikişlerini görebiliyordum.",
      "skills": "IM",
      "quiz": [
        [
          "Takvimdeki sıkışıklığın giderek artmasına ne yol açtı?",
          "Yer kalmayacağı kaygısıyla yapılan yedek başvurular",
          "Oyunlar uzayınca vapurun iskelede bavulları beklemesi",
          "Kuşların yeterince sık denenmemesi"
        ],
        [
          "Anlatıcı neden servis saatlerini sormayı sürdürüyor?",
          "Atölyede kazanılan zamanın ailelere bedelini görmek için",
          "İlk bavulun hangi okula gideceğini belirlemek için",
          "Yeni vapur saatlerini ayarlamak için"
        ]
      ],
      "notes": [
        "Yedek tarihler takvimi dolu gösterdikçe daha çok öğretmen ikinci bir tarih ayırtıyordu.",
        "Servisi kaçıran çocuklar, atölyede kazanılan zamanın öğretmene ve ailelere saatler süren bir yürüyüşe mal olabileceğini gösteriyor."
      ],
      "prompts": [
        "Hesabı yapılan ilk dört haftada Feride kaç bavulu hazır hâle getirdi?",
        "İğnelerle tutulan kayıt öğretmenlere verilen sözleri nasıl değiştirdi?",
        "Altı tiyatro daha yaptırmak atölyedeki sırayı neden uzatabilirdi?",
        "Kuklaları yatırma oyununu daha önce hiç denememiş bir okulda nasıl sınardın?",
        "Hangi bulgular seni bir sabah daha atölyeyi açmak yerine yeni bavullara para ayırmaya ikna ederdi?"
      ],
      "objective": "Bir değişikliğin bütün düzeni nasıl etkilediğini izle"
    }
  ]
};
if (typeof module !== 'undefined') module.exports = systemsCourse;
