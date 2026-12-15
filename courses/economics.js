'use strict';

const economicsCourse = {
  "id": "economics",
  "name": {
    "en": "Economics",
    "tr": "Ekonomi"
  },
  "icon": "chart",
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
    4,
    5,
    5
  ],
  "en": [
    {
      "title": "The blue hour",
      "body": "Every Sunday Ada had the last hour of daylight to herself. She could take her camera down to the harbour, play chess with her uncle or tidy the shed. She liked the harbour best and chess came a close second. One evening a neighbour asked her to paint a sign before dark. Ada said yes. As she washed the brush, she wondered what the favour had cost her. The neighbour had supplied the paint. Out on the water, the sails were turning a deep blue. Ada knew which hour she had given up.",
      "skills": "DI",
      "quiz": [
        [
          "Who provided the paint for the sign?",
          "The neighbour",
          "Ada’s chess partner",
          "A sailor at the harbour"
        ],
        [
          "What was the opportunity cost of painting the sign for Ada?",
          "An hour taking photos by the water",
          "A game of chess with her uncle",
          "An hour tidying the shed"
        ]
      ],
      "notes": [
        "The neighbour brought the paint, so Ada contributed her time.",
        "The best use Ada would have made of that hour was taking her camera to the harbour."
      ],
      "prompts": [
        "Which three activities could Ada choose for her free hour?",
        "Why can a favour cost Ada something even when the paint is free?",
        "How do the blue sails tell us what Ada misses?",
        "How would you work out the cost of giving up a free Saturday?",
        "Would adding together the value of all three activities fairly describe Ada’s sacrifice? Why?"
      ],
      "objective": "Identify the best alternative a choice displaces"
    },
    {
      "title": "The wandering baskets",
      "body": "At the harbour market, customers took their apples home in little wooden baskets. On Monday mornings the stalls were full of apples again, but the baskets were all over town. Mina put a sign by the scales. Each buyer would leave a coin and get it back on returning the basket. By Friday a pile of baskets stood beside the scales. One man brought three from his street. He said his neighbours had been happy to give them away. They had no plans to visit the market that week.",
      "skills": "VM",
      "quiz": [
        [
          "What does it mean to leave a “deposit” for a basket here?",
          "Hand over a coin that can be claimed back",
          "Pay a small fee for the fruit",
          "Put a coin aside at home"
        ],
        [
          "What most directly encouraged people to bring the baskets back?",
          "A reward for returning them",
          "A shortage of apples at the stalls",
          "A new rule about street collections"
        ]
      ],
      "notes": [
        "The buyer can recover the coin by bringing back a basket.",
        "A basket now earns a coin for whoever carries it back to Mina."
      ],
      "prompts": [
        "What could a customer collect at Mina’s scales?",
        "How does a deposit change the value of an empty basket?",
        "Why might one neighbour be willing to collect several baskets?",
        "How would you design a return scheme for cups at a concert?",
        "What else would you want to know before saying the deposit caused the whole increase in returns?"
      ],
      "objective": "Explain how a refundable deposit changes behaviour"
    },
    {
      "title": "One more colour",
      "body": "Ada’s print shop had an order for a hundred posters. The customer called to ask how much another twenty would cost. Ada’s apprentice divided the original bill by five. Ada asked him to look at the press. The design was ready, the right ink was in the tray and the paper had already been cut to size. The next twenty copies would use more paper, ink and time. The design work was finished. Then the customer rang again. Could the extra posters have a green border? The apprentice reached for the price list and a clean tray.",
      "skills": "ID",
      "quiz": [
        [
          "Why could the apprentice’s first estimate be too high for identical copies?",
          "It includes design work already done",
          "It leaves out the price of fresh paper",
          "It assumes a different paper size"
        ],
        [
          "Which request made the apprentice look for a clean tray?",
          "Adding a green border",
          "Printing a hundred copies",
          "Cutting the sheets to size"
        ]
      ],
      "notes": [
        "Dividing the bill spreads the original design cost across copies even though the next twenty need no further design work.",
        "The customer’s second call introduced a new colour."
      ],
      "prompts": [
        "Which three resources would another twenty identical posters use?",
        "Why might the cost of one extra poster differ from the average cost of the first hundred?",
        "What new work could the green border create in the print shop?",
        "How would you estimate the extra cost of letting one more visitor join a walking tour?",
        "When could filling the last twenty poster orders become more expensive than filling the first twenty?"
      ],
      "objective": "Separate an extra cost from an average cost"
    },
    {
      "title": "The empty packing table",
      "body": "Each morning the market team washed, weighed and packed pears in that order. The washers could clean thirty crates an hour. The single scale could handle twelve. Two packers together could finish twenty. By ten o’clock, clean pears stood in a long line beside the scale. The packing table was often empty. The manager planned to hire a third packer. Mina suggested borrowing a second scale and asking a spare helper to use it. That would let the team weigh twenty-four crates an hour. “Now,” she said, pointing at the packing table, “we may finally need your third packer.”",
      "skills": "DI",
      "quiz": [
        [
          "How many crates could the team weigh per hour with one scale?",
          "Twelve crates",
          "Twenty crates",
          "Thirty crates"
        ],
        [
          "What would limit the team once both scales were in use?",
          "Packing the pears",
          "Cleaning the fruit before weighing",
          "Weighing the clean pears"
        ]
      ],
      "notes": [
        "The original scale could weigh twelve crates in an hour.",
        "With two scales the team can weigh twenty-four crates, while the packers can finish only twenty."
      ],
      "prompts": [
        "Which task came between washing and packing the pears?",
        "Why did clean pears build up while the packing table stood empty?",
        "How would the line of waiting crates move after the second scale arrived?",
        "How could you spot the slowest step in a busy café?",
        "What assumptions underlie Mina’s estimate of twenty-four crates an hour?"
      ],
      "objective": "Find the step that limits total output"
    },
    {
      "title": "Two expensive Saturdays",
      "body": "On the first Saturday of June a basket of cherries cost more than usual. A fallen tree had blocked the road from the hill farms. The few growers who reached the harbour sold all their fruit. The market clerk noted that fewer baskets changed hands than on a normal Saturday. A week later the road was open again. A visiting choir arrived with six coaches of families, and the price of cherries rose above its usual level once more. This time the clerk counted more baskets sold than usual. At dinner she showed Mina two identical price tags and two very different pages in her notebook.",
      "skills": "MV",
      "quiz": [
        [
          "What can the clerk learn by looking at both price and sales?",
          "Different pressures can raise the same price",
          "High prices usually mean a smaller harvest",
          "Buyers always spend more when visitors arrive"
        ],
        [
          "What does “changed hands” mean in the market clerk’s notes?",
          "Were sold",
          "Were counted twice",
          "Were carried to a stall"
        ]
      ],
      "notes": [
        "A blocked road limited supply on the first Saturday, while visitors added demand on the second.",
        "The clerk kept track of completed sales of baskets."
      ],
      "prompts": [
        "What happened to the hill road on the first Saturday?",
        "How did the number of baskets sold differ between the two Saturdays?",
        "What would the two price tags alone hide about the market?",
        "Which records would you check to explain a rise in the price of concert tickets?",
        "Could the clerk still identify the cause if the choir arrived while the road was blocked? Why?"
      ],
      "objective": "Distinguish a supply shift from a demand shift"
    },
    {
      "title": "A ferry ticket in winter",
      "body": "The ferry company tried a higher fare on its morning service. When the month ended, total ticket sales had barely changed. The manager took this as a sign that passengers had few alternatives. Ada, who printed the tickets in two colours, noticed a pattern. Sales of green tickets to daily workers had held steady. Many of those passengers needed to be on the island by eight. Sales of blue tickets for day trips had fallen by half. Day visitors made up a small share of winter passengers, so their absence barely showed in the total. Ada wondered what the same fare would do in July, when the blue tickets usually filled a drawer.",
      "skills": "ID",
      "quiz": [
        [
          "Why might the fare change have a larger effect in July?",
          "Visitors then make up a larger share of passengers",
          "The workers then start their shifts earlier",
          "The ferry then runs fewer services"
        ],
        [
          "What happened to blue ticket sales during the trial?",
          "They fell by half",
          "They held steady throughout the month",
          "They rose slightly"
        ]
      ],
      "notes": [
        "The passengers whose purchases changed most account for more of the traffic in July.",
        "The passage states that the company sold half as many day-trip tickets during the trial."
      ],
      "prompts": [
        "Which ferry passengers carried green tickets?",
        "How can a large fall in blue ticket sales barely affect total sales?",
        "What alternatives might a day visitor have that an island worker lacks?",
        "How would you compare the effects of a pool fee on regular swimmers and occasional visitors?",
        "What evidence could show whether the higher fare caused the drop in day trips?"
      ],
      "objective": "Compare how readily different travellers can switch"
    },
    {
      "title": "The courtyard rehearsal",
      "body": "A music school rented the market courtyard on Thursday evenings. The fee covered a caretaker and extra lighting. Under the arches even a small choir sounded rich, so the school could leave its speakers at home. Directly above the courtyard, a studio recorded spoken books. Each Thursday its editor spent an extra hour cutting faint choruses out of the recordings. That hour appeared in the studio’s accounts. It appeared nowhere in the rental agreement. At a meeting the caretaker suggested moving rehearsals to Friday, when the studio closed early. The conductor pointed out that two singers worked on Fridays. Ada drew up a new list of costs and left room for the names of the people who would bear them.",
      "skills": "VM",
      "quiz": [
        [
          "What does “bear” mean in Ada’s list of costs?",
          "Carry the burden of",
          "Estimate the amount of",
          "Pass on a bill for"
        ],
        [
          "What was missing from the original agreement’s account of the rehearsal?",
          "The disruption to the studio upstairs",
          "The caretaker’s evening wages",
          "The cost of extra lighting"
        ]
      ],
      "notes": [
        "Ada wants to identify the people who actually experience each cost.",
        "The choir’s sound created extra work for an editor outside the rental agreement."
      ],
      "prompts": [
        "What task took the editor an extra hour each Thursday?",
        "How did the courtyard’s acoustics help one activity and hinder another?",
        "Who might lose out if the choir moved its rehearsal to Friday?",
        "How would you map the effects of an outdoor cinema on nearby shops and homes?",
        "Would reimbursing the editor make Thursday the best rehearsal night? What else matters?"
      ],
      "objective": "Account for costs borne by people outside an exchange"
    },
    {
      "title": "An apprentice at the press",
      "body": "Given an uninterrupted hour, Ada could print twelve menus or bind six notebooks. Her apprentice Deniz could print eight menus or bind two notebooks. When a café ordered both items, the owner suggested putting Ada on whichever job she did faster than Deniz. That description fitted both jobs. Deniz drew a line down the order sheet. For every notebook Ada bound, she gave up the chance to print two menus. For every notebook Deniz bound, the shop gave up four menus. If they each had one hour and the café needed exactly six notebooks, Ada could bind all six while Deniz printed eight menus. With the same hours, moving two notebooks to Deniz would free Ada to print only four menus. The owner folded the sheet and put it in his pocket.",
      "skills": "DI",
      "quiz": [
        [
          "How many menus could Deniz print in one uninterrupted hour?",
          "Eight",
          "Twelve",
          "Six"
        ],
        [
          "Why does assigning two notebooks to Deniz reduce menu output?",
          "Deniz gives up more menus per notebook",
          "Ada has to reset the printing press after binding",
          "Deniz needs help binding the last notebook"
        ]
      ],
      "notes": [
        "Deniz’s hourly alternatives are eight menus or two notebooks.",
        "Two notebooks occupy Deniz for the whole hour and save Ada only twenty minutes, enough for four menus."
      ],
      "prompts": [
        "What were Ada’s two possible hourly outputs?",
        "Why did comparing the workers’ speeds leave the café owner without a clear assignment?",
        "How many menus could the shop print if Ada bound five notebooks and Deniz bound one?",
        "How could two cooks use this reasoning when sharing bread making and dessert preparation?",
        "How might time spent switching tasks affect the comparison between the two plans?"
      ],
      "objective": "Use forgone output to compare two specialisations"
    },
    {
      "title": "A crate that fits",
      "body": "Three growers each used a different shape of delivery crate. The harbour stores wanted a single size so empty crates could travel back on any boat. A carpenter offered to make a standard crate. His prototype fitted every store’s shelves, yet none of the growers placed an order. Each expected to pay for new crates immediately and to keep arranging separate return trips until the others switched. Mina asked the carpenter to collect conditional orders. Each order would take effect only if all three growers signed by Friday. The first two signed that afternoon. The third grew long beans that bent against the sides of the prototype. On Thursday the carpenter brought a deeper tray and a set of measurements. Suddenly it mattered which parts of a crate actually had to match.",
      "skills": "MI",
      "quiz": [
        [
          "Why did Mina ask for conditional orders?",
          "To let the growers switch together",
          "To secure a reduction in the price of timber",
          "To give the stores a choice of suppliers"
        ],
        [
          "What detail could preserve the shared benefit while accommodating the bean grower?",
          "A deeper crate that still stacks with the others",
          "An extra boat for the longer produce",
          "A separate return day for each grower"
        ]
      ],
      "notes": [
        "Each grower feared changing alone and losing the benefit of shared returns.",
        "Compatible stacking could keep mixed return loads practical even if internal dimensions differ."
      ],
      "prompts": [
        "What shared use did the stores have in mind for the delivery boats?",
        "Why might each grower hesitate to order a crate that fits every shelf?",
        "What does the bean grower’s objection reveal about the cost of uniformity?",
        "How could local libraries agree on a compatible system for returning borrowed books?",
        "What would you need to test before accepting the carpenter’s deeper tray?"
      ],
      "objective": "Recognise the value of a shared standard"
    },
    {
      "title": "The parcel bonus",
      "body": "The island delivery service promised a bonus to the team that dispatched the most parcels in a week. By Wednesday the team at the harbour had doubled its count. Customers, however, kept asking when their orders would arrive. Mina opened a cupboard behind the dispatch desk. It held twelve neat boxes, each containing one of the twelve jars a café had ordered together. Under the old arrangement the team would have packed all twelve jars in a single padded carton. Each new box needed a label, a separate entry in the ledger and a place on the boat. The supervisor proposed counting complete orders delivered on time instead. Deniz wondered how long it would take before the quickest orders began to jump the queue.",
      "skills": "VI",
      "quiz": [
        [
          "What does “jump the queue” mean here?",
          "Get served out of turn",
          "Miss the next departure",
          "Go to another desk"
        ],
        [
          "Which orders might be neglected under the supervisor’s proposal?",
          "Orders requiring lengthy preparation",
          "Orders small enough to carry",
          "Orders close to the dispatch desk"
        ]
      ],
      "notes": [
        "Deniz imagines staff giving priority to orders they can finish quickly.",
        "Workers rewarded for timely completions might favour several simple orders over a single difficult one."
      ],
      "prompts": [
        "How many jars did the café order?",
        "How did the team turn one order into twelve parcels?",
        "Why might the extra boxes delay other deliveries?",
        "What would you record to track customers’ actual waiting time?",
        "How might you detect whether a bonus was pushing difficult orders to the back?"
      ],
      "objective": "Notice when a target distorts the work"
    },
    {
      "title": "A tent until noon",
      "body": "On Thursday morning the market committee had until noon to book a tent for Saturday’s poetry festival. The deposit was substantial and would be lost if the committee cancelled. An updated forecast was due at four. By then the tent might have gone to another customer. When the committee asked for more time, the supplier offered to hold the tent until five for a modest fee, payable whatever the committee decided. The treasurer compared that fee with the full deposit. Ada asked a different question. What could the forecast say that would actually change their plans? The sound engineer needed a roof even in sunshine, but the library could lend them its covered terrace if the audience was small and conditions were dry. Ada went to check the advance bookings before answering the supplier.",
      "skills": "IM",
      "quiz": [
        [
          "When would the extra hours be least valuable?",
          "If every likely forecast led to the same decision",
          "If a second festival wanted to hire the tent",
          "If most tickets were still unsold"
        ],
        [
          "What does the fee secure for the organisers?",
          "The option to decide later",
          "A lower deposit on the festival tent",
          "A covered terrace"
        ]
      ],
      "notes": [
        "When the decision is already settled, learning the forecast before committing adds little.",
        "The supplier agrees to keep the tent available until five while the organisers consider their plans."
      ],
      "prompts": [
        "What new information is due at four?",
        "How does the holding fee differ from the deposit?",
        "Why does Ada check how many tickets have sold?",
        "Suppose the library withdrew its offer. How would that affect the value of waiting?",
        "What would you need to know before paying to keep the tent available?"
      ],
      "objective": "Weigh the value of waiting for information"
    },
    {
      "title": "The white squares on the tide board",
      "body": "The first thing Ada noticed when she arrived at the harbour was a horse eating a corner of her new timetable. The second was a row of empty white squares on the tide board. Behind her, a dozen carts stood nose to tail along the lane. Mina was picking through a tray of strawberries, quietly setting aside the ones that had begun to soften. Out on the water the island boat waited with its doors open.\n\nThe harbour had one loading ramp. For two hours around high tide, the deck of the boat sat level with the stone quay and a cart could roll straight across. At other times the crew carried goods down a flight of narrow steps, a basket at a time. A cart usually took ten minutes to unload on the level. The harbour master had divided those two hours into twelve equal appointments. Each white square on the board represented one of them.\n\nThree weeks earlier the traders had applauded the idea. Under the old system the first cart in line went first. Some growers had taken to sleeping on the quay. A bakery paid a boy to stand in line with an empty handcart until the bread came out of the oven. With appointments, everyone could stay home a little longer and arrive just in time. Ada had printed the timetable on thick card so it would last the season.\n\nNow the harbour master touched the first white square. “Reserved,” he said. He touched the second. “Reserved too.” A square stayed white until the cart arrived, when he coloured it in with blue chalk. The first two carts belonged to a grower in the hills. He had booked four places as soon as the office opened on Monday. He expected to use at least two. How many more he needed depended on how much fruit ripened overnight.\n\nMina had tried to book on Tuesday. Every place was taken. She could still wait in the lane in case someone failed to appear. Under the new rules the crew had to give a missing cart its full ten minutes before calling anyone else forward. By the time a square was officially free, the next appointment had begun. The crew could squeeze in a waiting cart only when another load went through unusually fast.\n\nAt the evening meeting a merchant offered to buy the first four appointments every morning. The money would pay for another pair of hands on the steps. A strawberry grower asked whether the merchant would still want the places on days when his warehouse was full. He thought for a moment. He would keep them, he said, in case a customer called. From the back of the room someone laughed. The grower from the hills was nodding in recognition.\n\nDeniz turned over a spare timetable. He drew twelve circles, then drew a line through the middle of each. On the left the harbour master could write the name of the person holding the appointment. On the right he could put a tick when the cart was ready at the gate. At the start of each appointment the crew would take the named cart if it was ready. Otherwise the first cart on a waiting list would go straight onto the ramp.\n\nA woman who brought cheese from the far side of the river pointed out a snag. The bridge opened for tall boats without much warning. To be sure of a tick she would have to leave home half an hour earlier. The old queue, she said, would simply move to the road beside the bridge. Mina put down her pencil. She had been planning to count the carts left in the lane at noon as a measure of success.\n\nThey agreed to try the circles on alternate market mornings for a fortnight. The market opened three mornings a week, giving each arrangement three turns. Every market morning Deniz would record the loads carried across the ramp and the minutes it stood idle. Mina would ask a sample of traders when they left home and when they finished unloading. She would also visit the farms of people who had stopped coming. A short queue could mean that everyone got through quickly or that some people had given up.\n\nThe following Monday Ada arrived with a fresh stack of cards. In the margin of each she had left room for the weather, the hour of high tide and any delay at the bridge. Two weeks would give them a handful of mornings to compare. Before the first bell sounded, the woman with the cheese rolled up to the gate. She had a question about the waiting list. Could she put her name down for a neighbour? Ada turned a card over and began to write.",
      "skills": "IM",
      "quiz": [
        [
          "Why could the ramp stand idle even with carts waiting nearby?",
          "The crew had to hold each place for ten minutes",
          "The bridge opened before every appointment",
          "The crew needed a second ramp for extra carts"
        ],
        [
          "What makes Mina’s revised approach more informative than a count at noon?",
          "It includes delays elsewhere and traders who stayed home",
          "It shows which traders would pay for early appointments",
          "It records how many people see the timetable"
        ]
      ],
      "notes": [
        "A late cart kept its appointment until the whole interval had elapsed, leaving no time to use that interval for another cart.",
        "Asking about departure times and visiting absent growers can reveal costs that disappear from a count of carts in the lane."
      ],
      "prompts": [
        "What did a white square indicate before the trial?",
        "Why was it useful for a grower to reserve more places than he expected to need?",
        "How might the bridge opening change the apparent success of the new rule?",
        "What would you record to compare the two systems on mornings with different tides?",
        "Would you allow traders to join the waiting list for neighbours, and how would you judge the result?"
      ],
      "objective": "Design and evaluate a fair allocation of scarce time"
    }
  ],
  "tr": [
    {
      "title": "Mavi saat",
      "body": "Ada, pazar akşamları gün batımından önceki son saati kendine ayırırdı. Bazen fotoğraf makinesini alıp limana iner, bazen dayısıyla satranç oynar, bazen de bahçedeki kulübeyi toplardı. En çok limana inmeyi severdi. Satranç ikinci sırada gelirdi. Bir akşam komşusu, hava kararmadan dükkânın tabelasını boyamasını rica etti. Ada da kabul etti. Fırçayı yıkarken bu iyiliğin kendisine neye mal olduğunu düşündü. Boyayı komşusu getirmişti. Fırçayı da bahçedeki kulübeden almış, işini tek kuruş harcamadan bitirmişti. Başını kaldırıp denize baktı. Yelkenler yavaş yavaş koyu maviye dönüyordu. Ada o gün neler kaçırdığını o an anladı.",
      "skills": "DI",
      "quiz": [
        [
          "Tabela için boyayı kim getirmişti?",
          "Komşusu",
          "Satranç oynadığı dayısı",
          "Limandaki bir denizci"
        ],
        [
          "Tabelayı boyamanın Ada için fırsat maliyeti neydi?",
          "Limanda fotoğraf çekerek geçireceği bir saat",
          "Dayısıyla oynayacağı bir el satranç",
          "Kulübeyi toplama fırsatı"
        ]
      ],
      "notes": [
        "Komşusu boyayı getirmiş, Ada da zamanını ayırmıştı.",
        "Ada o saati kendine ayırabilseydi ilk tercihi limanda fotoğraf çekmek olacaktı."
      ],
      "prompts": [
        "Ada boş saatinde hangi üç etkinlikten birini seçebiliyordu?",
        "Boyayı komşusu getirdiği hâlde tabelayı boyamak Ada’ya neden bir şeylere mal oldu?",
        "Mavi yelkenler Ada’nın kaçırdığı fırsat hakkında bize ne anlatıyor?",
        "Boş bir cumartesi gününden vazgeçmenin sana maliyetini nasıl hesaplarsın?",
        "Ada’nın vazgeçtiği üç etkinliğin değerini toplamak doğru bir ölçü verir mi? Neden?"
      ],
      "objective": "Bir seçimle vazgeçilen en değerli seçeneği bul"
    },
    {
      "title": "Gezgin sepetler",
      "body": "Liman pazarında elma alanlar meyvelerini küçük tahta sepetlerle eve götürürdü. Pazartesi sabahları tezgâhlar yine elmayla dolar, sepetlerse kasabanın dört bir yanında kalırdı. Mina bir gün terazinin yanına bir duyuru astı. Sepeti götüren bir lira depozito bırakacak, geri getiren de bir lira alacaktı. Cuma günü terazinin yanında bir sepet yığını vardı. Bir adam kendi sokağından üç sepet getirmişti. Mina, komşularının sepetleri neden kendisine verdiğini sordu. Adam terazinin yanındaki yığına bakıp gülümsedi. O hafta komşularından kimsenin pazara uğramaya niyeti yoktu. Onun yoluysa her sabah oradan geçiyordu.",
      "skills": "VM",
      "quiz": [
        [
          "Sepet için “depozito” bırakmak ne anlama geliyor?",
          "Geri alınabilecek bir para vermek",
          "Meyvenin ücretini önceden ödemek",
          "Eve dönüş parasını saklamak"
        ],
        [
          "Sepetleri geri getirmeyi hangi değişiklik cazip kıldı?",
          "İade karşılığında para verilmesi",
          "Tezgâhlarda elmanın giderek azalması",
          "Sokaklara göre toplama günü belirlenmesi"
        ]
      ],
      "notes": [
        "Mina sepet teslim edilince bir lirayı geri veriyor.",
        "Boş sepeti pazara götüren kişi artık bunun karşılığında para alabiliyor."
      ],
      "prompts": [
        "Mina’nın terazisine boş bir sepet götüren ne alabiliyordu?",
        "Depozito boş bir sepetin değerini nasıl değiştiriyor?",
        "Her sabah pazardan geçen adam komşularının sepetlerini neden toplamış olabilir?",
        "Bir konserde bardakların geri gelmesi için nasıl bir sistem kurarsın?",
        "Sepet iadelerindeki artışın tamamını depozitoya bağlamak için başka neleri bilmek gerekir?"
      ],
      "objective": "Depozitonun davranışları nasıl değiştirdiğini açıkla"
    },
    {
      "title": "Bir renk daha",
      "body": "Ada’nın matbaası yüz afişlik bir sipariş almıştı. Müşteri arayıp yirmi tane daha bastırmanın kaça mal olacağını sordu. Çırak ilk faturadaki tutarı beşe böldü. Ada ondan makineye bir göz atmasını istedi. Tasarım hazırdı. İstenen renkte mürekkep haznede duruyordu. Kâğıtlar da uygun boyda kesilmişti. Yirmi afiş daha basmak için biraz daha kâğıt, mürekkep ve zaman gerekecekti. Tasarım için gereken çalışma çoktan bitmişti. Tam o sırada telefon yeniden çaldı. Müşteri bu kez ek afişlerin kenarına yeşil bir çerçeve istiyordu. Çırak fiyat listesini eline aldı, sonra da temiz bir mürekkep haznesi aramaya koyuldu.",
      "skills": "ID",
      "quiz": [
        [
          "Aynı afişlerden basılacaksa çırağın ilk hesabı neden yüksek çıkabilir?",
          "Bitmiş tasarım işini de hesaba katıyor",
          "Yeni kâğıdın maliyetini hesaptan çıkarıyor",
          "Farklı boyda kâğıt kullanılacağını varsayıyor"
        ],
        [
          "Çırak hangi istek üzerine temiz bir hazne aradı?",
          "Yeşil çerçeve eklenmesi",
          "Yüz afişin birlikte basılması",
          "Kâğıtların uygun boyda kesilmesi"
        ]
      ],
      "notes": [
        "Faturayı bölmek tasarım giderinden de pay ayırıyor, oysa aynı afişler için yeniden tasarım yapılmayacak.",
        "Müşteri ikinci aramasında afişlerin kenarına yeşil bir çerçeve istedi."
      ],
      "prompts": [
        "Aynı afişten yirmi tane daha basmak için hangi üç kaynak gerekiyor?",
        "Fazladan bir afişin maliyeti ilk yüz afişin ortalama maliyetinden neden farklı olabilir?",
        "Yeşil çerçeve isteği matbaada hangi ek işlere yol açabilir?",
        "Bir yürüyüş turuna bir kişi daha almanın ek maliyetini nasıl hesaplarsın?",
        "Son yirmi afişi basmak hangi koşullarda ilk yirmisini basmaktan daha pahalı olabilir?"
      ],
      "objective": "Ek maliyet ile ortalama maliyeti ayırt et"
    },
    {
      "title": "Boş paketleme masası",
      "body": "Pazardaki ekip her sabah armutları önce yıkıyor, sonra tartıyor, en son da paketliyordu. Yıkama ekibi saatte otuz kasa armut temizleyebiliyordu. Tek terazide bir saatte ancak on iki kasa tartılıyordu. Paketlemede çalışan iki kişi birlikte saatte yirmi kasa hazırlayabiliyordu. Sabah saat onda yıkanmış armut kasaları terazinin yanında uzun bir sıra oluşturmuştu. Paketleme masasıysa sık sık boş kalıyordu. Müdür paketleme için üçüncü bir işçi almayı düşündü. Mina, yan tezgâhtan bir terazi daha ödünç alıp boşta duran bir yardımcıyı başına geçirmeyi önerdi. Böylece saatte yirmi dört kasa tartılabilecekti. Mina paketleme masasını gösterdi. “İşte o zaman üçüncü işçiye ihtiyacımız olabilir.”",
      "skills": "DI",
      "quiz": [
        [
          "Ekip tek teraziyle saatte kaç kasa tartabiliyordu?",
          "On iki kasa",
          "Yirmi kasa",
          "Otuz kasa"
        ],
        [
          "İki terazi çalışırsa hangi aşama yetişmekte zorlanır?",
          "Armutların paketlenmesi",
          "Meyvelerin tartılmadan önce yıkanması",
          "Yıkanmış armutların tartılması"
        ]
      ],
      "notes": [
        "İlk terazide bir saatte on iki kasa tartılabiliyordu.",
        "İki terazi saatte yirmi dört kasaya ulaşırken paketleme ekibinin kapasitesi yirmi kasada kalıyor."
      ],
      "prompts": [
        "Armutlar yıkandıktan sonra paketlenmeden önce hangi işlemden geçiyor?",
        "Temiz kasalar birikirken paketleme masası neden boş kalıyor?",
        "İkinci terazi gelince bekleyen kasalar bu kez nerede birikebilir?",
        "Kalabalık bir kafede işleri yavaşlatan aşamayı nasıl bulursun?",
        "Mina saatte yirmi dört kasa tartılabileceğini söylerken hangi koşulların sağlanacağını varsayıyor?"
      ],
      "objective": "Toplam üretimi sınırlayan aşamayı belirle"
    },
    {
      "title": "İki pahalı cumartesi",
      "body": "Haziranın ilk cumartesi günü pazarda bir sepet kiraz her zamankinden pahalıydı. Devrilen bir ağaç, yamaçtaki bahçelerden limana inen yolu kapatmıştı. Pazara ulaşabilen birkaç üretici bütün kirazlarını sattı. Pazar görevlisi o gün normal bir cumartesiye göre daha az sepetin el değiştirdiğini defterine yazdı. Bir hafta sonra yol yeniden açılmıştı. Kasabaya konser vermeye gelen koroyu dinlemek için altı otobüs dolusu aile limana indi. Kirazın fiyatı yine alışılmış düzeyin üzerine çıktı. Bu kez görevli, satılan sepet sayısının normalden fazla olduğunu fark etti. Akşam yemeğinde Mina’ya birbirinin aynısı iki fiyat etiketiyle defterinden birbirinden çok farklı iki sayfa gösterdi.",
      "skills": "MV",
      "quiz": [
        [
          "Görevli fiyatla satış miktarına birlikte bakınca hangi sonuca ulaşabilir?",
          "Aynı fiyat artışının farklı nedenleri olabilir",
          "Yüksek fiyat genellikle hasadın azaldığını gösterir",
          "Ziyaretçi gelince herkes daha çok harcar"
        ],
        [
          "Görevlinin defterinde sepetlerin “el değiştirmesi” ne anlama geliyor?",
          "Satılmaları",
          "İki kez sayılmaları",
          "Tezgâha taşınmaları"
        ]
      ],
      "notes": [
        "İlk hafta kapanan yol arzı sınırlarken ikinci hafta ziyaretçiler talebi artırdı.",
        "Görevli, satışı gerçekleşen kiraz sepetlerinin sayısını kaydediyordu."
      ],
      "prompts": [
        "İlk cumartesi yamaçtan limana inen yolda ne olmuştu?",
        "İki cumartesi günü satılan sepet sayıları arasında nasıl bir fark vardı?",
        "Yalnızca iki fiyat etiketine bakan biri pazardaki hangi değişimi gözden kaçırır?",
        "Konser biletlerinin neden pahalandığını anlamak için hangi kayıtlara bakarsın?",
        "Koro yolun kapalı olduğu gün gelseydi görevli fiyat artışının nedenini ayırt edebilir miydi? Neden?"
      ],
      "objective": "Arz değişimini talep değişiminden ayır"
    },
    {
      "title": "Kış tarifesi",
      "body": "Vapur işletmesi sabah seferinde daha yüksek bir bilet fiyatı denedi. Ay sonunda toplam satış sayısı pek değişmemişti. Müdür, yolcuların fazla seçeneği olmadığı sonucuna vardı. Biletleri iki ayrı renkte basan Ada ise sipariş defterinde ilginç bir ayrıntı gördü. Adaya işe gidenler için basılan yeşil biletlerin satışında değişiklik yoktu. Bu yolcuların çoğunun saat sekizde adada olması gerekiyordu. Günübirlik ziyaretçilere satılan mavi biletlerin sayısıysa yarıya inmişti. Kışın yolcuların çok küçük bir bölümünü oluşturan bu grubun eksikliği toplam sayıya pek yansımamıştı. Ada, mavi biletlerin tek başına bir çekmeceyi doldurduğu temmuz ayında aynı fiyat değişikliğinin nasıl bir sonuç vereceğini merak etti.",
      "skills": "ID",
      "quiz": [
        [
          "Fiyat artışı temmuz ayında neden daha büyük bir etki yaratabilir?",
          "Ziyaretçilerin yolcular içindeki payı büyür",
          "İşçiler mesaiye daha erken başlar",
          "Vapurun günlük sefer sayısı azalır"
        ],
        [
          "Deneme sırasında mavi biletlerin satışında ne oldu?",
          "Yarıya indi",
          "Ay boyunca aynı kaldı",
          "Biraz arttı"
        ]
      ],
      "notes": [
        "Fiyata en belirgin tepkiyi veren grup temmuz ayında toplam yolcular içinde daha geniş yer tutuyor.",
        "Metinde günübirlik ziyaretçilere satılan bilet sayısının yarıya düştüğü belirtiliyor."
      ],
      "prompts": [
        "Yeşil biletleri hangi yolcular kullanıyordu?",
        "Mavi bilet satışlarındaki büyük düşüş toplam sayıyı nasıl bu kadar az etkiledi?",
        "Adaya işe giden birinin yararlanamayacağı hangi seçenekler günübirlik bir ziyaretçiye açık olabilir?",
        "Havuz ücretindeki bir artışın düzenli ve ara sıra gelen yüzücülere etkisini nasıl karşılaştırırsın?",
        "Günübirlik gezilerin azalmasında fiyat artışının rolünü hangi verilerle sınarsın?"
      ],
      "objective": "Yolcuların alternatiflere geçiş imkânlarını karşılaştır"
    },
    {
      "title": "Avludaki prova",
      "body": "Bir müzik okulu perşembe akşamları pazarın taş avlusunu kiraladı. Kira bedeli, görevlinin ücretini ve ek aydınlatma giderini karşılıyordu. Kemerlerin altında küçük bir koronun bile sesi gür çıkıyordu. Böylece okulun hoparlör taşımasına gerek kalmıyordu. Avlunun hemen üst katındaki stüdyoda ise sesli kitap kaydı yapılıyordu. Stüdyonun ses editörü her perşembe, kayıtlara uzaktan karışan koro sesini temizlemek için fazladan bir saat çalışıyordu. Bu saat stüdyonun hesaplarında görünüyordu. Kira sözleşmesindeyse bundan hiç söz edilmiyordu. Bir toplantıda avlu görevlisi, provaların stüdyonun erken kapandığı cuma gününe alınmasını önerdi. Şef, iki koristin cuma akşamları çalıştığını hatırlattı. Ada yeni bir maliyet listesi hazırladı. Her kalemin yanına o yükü kimin sırtlanacağını yazmak için yer bıraktı.",
      "skills": "VM",
      "quiz": [
        [
          "Listede geçen “sırtlanmak” sözü hangi anlamda kullanılmış?",
          "Bir yükü üstlenmek",
          "Bir bedeli hesaplamak",
          "Bir gideri başkasına aktarmak"
        ],
        [
          "İlk kira sözleşmesinin dışında kalan etki hangisiydi?",
          "Üst kattaki stüdyonun aksayan işi",
          "Görevlinin akşam mesaisi",
          "Ek aydınlatma gideri"
        ]
      ],
      "notes": [
        "Ada her maliyetin sonuçlarına kimin katlanacağını görmek istiyor.",
        "Koro, kira sözleşmesine taraf olmayan bir ses editörüne fazladan iş çıkarıyor."
      ],
      "prompts": [
        "Ses editörü perşembe akşamları hangi işe fazladan bir saat ayırıyordu?",
        "Avlunun ses özelliği iki farklı işi nasıl etkiledi?",
        "Prova cuma gününe alınsa bu değişiklik kimleri zor durumda bırakabilir?",
        "Bir açık hava sinemasının çevredeki ev ve dükkânlara etkisini nasıl araştırırsın?",
        "Editörün ek ücretini ödemek perşembeyi en iyi prova günü yapar mı? Başka neler önemli?"
      ],
      "objective": "Bir alışverişin başkalarına yüklediği maliyetleri hesaba kat"
    },
    {
      "title": "Çırağın hesabı",
      "body": "Ada bir saat ara vermeden çalışırsa on iki menü basabiliyor ya da altı defter ciltleyebiliyordu. Çırağı Deniz ise aynı sürede sekiz menü basabiliyor ya da iki defter ciltleyebiliyordu. Bir kafe her iki üründen de sipariş verince kafenin sahibi, Ada’nın Deniz’den daha hızlı yaptığı işe geçmesini önerdi. Bu tanım iki işe de uyuyordu. Deniz sipariş kâğıdını bir çizgiyle ikiye ayırdı. Ada her defter için iki menü basma fırsatından vazgeçiyordu. Deniz bir defter ciltlediğinde ise matbaa dört menüden oluyordu. İkisinin de birer saati varsa ve kafeye tam altı defter gerekiyorsa Ada altısını da ciltlerken Deniz sekiz menü basabilirdi. İki defteri Deniz’e devretmek, Ada’ya ancak dört menü basacak kadar zaman kazandıracaktı. Kafenin sahibi kâğıdı katlayıp cebine koydu.",
      "skills": "DI",
      "quiz": [
        [
          "Deniz bir saat aralıksız çalışarak kaç menü basabiliyordu?",
          "Sekiz",
          "On iki",
          "Altı"
        ],
        [
          "İki defteri Deniz’e devretmek basılan menü sayısını neden azaltıyor?",
          "Deniz defter başına daha fazla menüden vazgeçiyor",
          "Ada’nın baskı makinesini yeniden ayarlaması gerekiyor",
          "Deniz son defteri tek başına ciltleyemiyor"
        ]
      ],
      "notes": [
        "Deniz bir saatte sekiz menü basabiliyor veya iki defter ciltleyebiliyor.",
        "Deniz iki deftere bir saat ayırırken Ada yalnızca yirmi dakika kazanır, bu da dört menü basmaya yeter."
      ],
      "prompts": [
        "Ada bir saatte hangi iki üretim seçeneğinden birini gerçekleştirebilir?",
        "Yalnızca çalışma hızlarını karşılaştırmak kafe sahibine neden yol göstermedi?",
        "Ada beş, Deniz bir defter ciltlese kalan sürede toplam kaç menü basılabilir?",
        "İki aşçı ekmek ve tatlı işlerini paylaşırken bu hesaptan nasıl yararlanabilir?",
        "İş değiştirirken kaybedilen zaman iki planın karşılaştırılmasını nasıl etkiler?"
      ],
      "objective": "Uzmanlaşmayı vazgeçilen üretim miktarı üzerinden karşılaştır"
    },
    {
      "title": "Kasaların ortak ölçüsü",
      "body": "Limana ürün gönderen üç üreticinin kasaları birbirinden farklıydı. Dükkân sahipleri, boş kasaları dönüşte herhangi bir tekneye yükleyebilmek için ortak bir ölçü istiyordu. Bir marangoz örnek bir kasa yaptı. Kasa her dükkânın rafına sığıyordu. Yine de üreticilerin hiçbiri sipariş vermedi. Her biri yeni kasaların parasını hemen ödeyecek, diğerleri de bu ölçüye geçene kadar kendi dönüş seferini ayrıca ayarlayacaktı. Mina marangozdan koşullu sipariş toplamasını istedi. Her sipariş ancak cuma gününe kadar üç üretici de imza verirse geçerli olacaktı. İlk ikisi o öğleden sonra imzaladı. Üçüncüsü uzun fasulye yetiştiriyordu. Fasulyelerin uçları yeni kasanın kenarına dayanıp kıvrılıyordu. Perşembe günü marangoz, bir elinde daha derin bir hazne, diğerinde bir ölçü listesiyle çıkageldi. Artık kasaların hangi bölümlerinin aynı olması gerektiği önem kazanmıştı.",
      "skills": "MI",
      "quiz": [
        [
          "Mina neden koşullu sipariş toplanmasını önerdi?",
          "Üreticilerin birlikte geçiş yapabilmesi için",
          "Kerestenin fiyatında indirim alabilmek için",
          "Dükkânlara farklı tedarikçiler sunabilmek için"
        ],
        [
          "Hangi çözüm ortak yararı korurken fasulye üreticisine de uygun olabilir?",
          "Diğerleriyle üst üste konabilen daha derin kasa",
          "Uzun ürünleri taşıyacak ek bir tekne",
          "Her üretici için ayrı bir dönüş günü"
        ]
      ],
      "notes": [
        "Birlikte geçiş yapılırsa tek başına yeni kasa alıp ayrı sefer düzenlemeyi sürdüren bir üretici kalmayacak.",
        "Uyumlu biçimde üst üste dizilebilen kasalar, iç ölçüleri farklı olsa da aynı teknede taşınabilir."
      ],
      "prompts": [
        "Dükkân sahipleri dönüş yolundaki tekneleri nasıl kullanmak istiyordu?",
        "Her rafa sığan bir kasayı sipariş etmekte üreticiler neden tereddüt etti?",
        "Fasulye üreticisinin itirazı tek tip kasanın maliyeti hakkında ne gösteriyor?",
        "Mahalle kütüphaneleri kitapların farklı şubelere iadesi için nasıl bir ortak sistem kurabilir?",
        "Marangozun daha derin haznesini kabul etmeden önce neleri denemek gerekir?"
      ],
      "objective": "Ortak bir standardın nerede değer yarattığını belirle"
    },
    {
      "title": "Koli başına prim",
      "body": "Adaya yük taşıyan şirket, bir haftada en çok koli gönderen ekibe prim vereceğini duyurdu. Çarşamba gününe gelindiğinde liman ekibi gönderdiği koli sayısını ikiye katlamıştı. Müşterilerse hâlâ siparişlerinin ne zaman ellerine geçeceğini soruyordu. Mina, sevkiyat masasının arkasındaki dolabı açtı. Rafta özenle hazırlanmış on iki kutu duruyordu. Bir kafenin tek seferde sipariş ettiği on iki kavanoz ayrı ayrı paketlenmişti. Eskiden kavanozların hepsi aralarına dolgu malzemesi konarak tek bir koliye yerleştirilirdi. Artık her kutu için ayrı bir etiket, defterde ayrı bir kayıt ve teknede ayrı bir yer gerekiyordu. Şef bundan böyle zamanında ve eksiksiz teslim edilen siparişleri saymayı önerdi. Deniz, bu kez de kısa sürede hazırlanabilen siparişlerin ne zaman sıranın önüne geçmeye başlayacağını merak etti.",
      "skills": "VI",
      "quiz": [
        [
          "“Sıranın önüne geçmek” burada ne anlama geliyor?",
          "Sırası gelmeden işleme alınmak",
          "Bir sonraki seferi kaçırmak",
          "Başka bir görevliye yönlendirilmek"
        ],
        [
          "Şefin önerisi uygulanırsa hangi siparişler ihmal edilebilir?",
          "Hazırlığı uzun sürenler",
          "Tek kişinin taşıyabildikleri",
          "Sevkiyat masasına yakın duranlar"
        ]
      ],
      "notes": [
        "Deniz, çabuk hazırlanabilen siparişlere öncelik verileceğini düşünüyor.",
        "Ekip, tek bir zahmetli siparişle uğraşacağı sürede birkaç kolay siparişi bitirmeyi tercih edebilir."
      ],
      "prompts": [
        "Kafe kaç kavanoz sipariş etmişti?",
        "Ekip tek bir siparişten nasıl on iki koli çıkardı?",
        "Ek kutular diğer teslimatları neden geciktirebilir?",
        "Müşterilerin gerçekte ne kadar beklediğini ölçmek için hangi saatleri kaydederdin?",
        "Primin zor siparişleri geri plana itip itmediğini nasıl anlarsın?"
      ],
      "objective": "Bir hedefin işi nasıl saptırabildiğini fark et"
    },
    {
      "title": "Öğleye kadar karar",
      "body": "Perşembe sabahı pazar komitesinin, cumartesi günkü şiir şenliği için çadır kiralayıp kiralamayacağına öğlene kadar karar vermesi gerekiyordu. İstenen kapora epey yüksekti ve komite vazgeçerse bu parayı geri alamayacaktı. Yeni hava tahmini saat dörtte açıklanacaktı. O saate kadar çadırı bir başkası kiralayabilirdi. Komite biraz daha süre isteyince kiralama şirketi, küçük bir ücret karşılığında çadırı beşe kadar ayırmayı teklif etti. Komite hangi kararı verirse versin bu ücreti ödeyecekti. Sayman, istenen ücretle kapora tutarını karşılaştırdı. Ada ise hava tahmininde ne duysalar kararlarının değişeceğini sordu. Hava güneşli olsa bile ses teknisyeninin üstü kapalı bir yere ihtiyacı vardı. Öte yandan yağış beklenmiyorsa ve dinleyici sayısı az olursa kütüphane, üstü örtülü terasını kullanmalarına izin verecekti. Ada, şirkete yanıt vermeden önce o güne kadar kaç bilet satıldığına bakmaya gitti.",
      "skills": "IM",
      "quiz": [
        [
          "Beklemek hangi durumda en az yararı sağlar?",
          "Olası tüm hava tahminleri aynı karara götürüyorsa",
          "Çadıra başka bir şenlik de talip olmuşsa",
          "Biletlerin çoğu henüz satılmamışsa"
        ],
        [
          "Komite küçük ücreti ödeyerek ne kazanıyor?",
          "Kararını erteleme hakkı",
          "Çadırın kaporasında indirim",
          "Kapalı bir teras"
        ]
      ],
      "notes": [
        "Tahmin nasıl olursa olsun verilecek karar değişmeyecekse yeni bilgiyi önceden edinmenin yararı azdır.",
        "Şirket, komite kararını düşünürken çadırı saat beşe kadar başkasına vermemeyi kabul ediyor."
      ],
      "prompts": [
        "Saat dörtte hangi yeni bilgi açıklanacak?",
        "Çadırı birkaç saat ayırtma ücretiyle kapora arasında nasıl bir fark var?",
        "Ada neden kaç bilet satıldığını öğrenmek istiyor?",
        "Kütüphane teklifini geri çekse beklemenin değeri nasıl değişir?",
        "Çadırı ayırtma ücretini ödemeden önce hangi bilgileri edinmek isterdin?"
      ],
      "objective": "Bilgi beklemenin değerini seçenekler üzerinden tart"
    },
    {
      "title": "Gelgit çizelgesindeki beyaz kareler",
      "body": "Ada limana vardığında ilk gözüne çarpan şey, yeni bastığı sefer çizelgesini köşesinden kemiren bir at oldu. Sonra gelgit saatlerinin yazılı olduğu tahtadaki beyaz karelere takıldı gözü. Tek sıra hâlinde uzanan karelerin hepsi boştu. Oysa arkasındaki dar sokakta bir düzine at arabası burun buruna bekliyordu. Mina önündeki çilek kasasını gözden geçiriyor, yumuşamaya başlayanları sesini çıkarmadan tek tek ayırıyordu. Ada vapuru, güverteye açılan kapıları ardına kadar açık, rıhtımda yükünü bekliyordu. İlk araba çoktan güverteye çıkmış olmalıydı.\n\nLimanda araçların geçebileceği tek bir yükleme rampası vardı. Suların en yüksek düzeye ulaştığı saatin bir saat öncesinden bir saat sonrasına kadar vapurun güvertesiyle taş rıhtım hemen hemen aynı hizaya gelirdi. Bu süre içinde arabalar doğruca güverteye çıkabilirdi. Günün geri kalanında tayfalar malları daracık bir merdivenden sepet sepet indirmek zorundaydı. Rampa kullanılabildiğinde bir arabanın boşaltılması genellikle on dakika sürüyordu. Liman sorumlusu da bu iki saati onar dakikalık on iki eşit dilime ayırmış, her dilim için tahtaya beyaz bir kare çizmişti.\n\nÜç hafta önce toplantıda bu öneriyi duyan esnaf hep birlikte alkışlamıştı. Eski düzende sıranın en önündeki araba ilk geçiş hakkını elde ederdi. Bazı üreticiler geceleri rıhtımda uyumaya başlamıştı. Hatta bir fırıncı, ekmekler fırından çıkana kadar boş bir el arabasıyla kuyrukta beklesin diye bir delikanlıya para ödüyordu. Artık herkes evinde biraz daha kalabilecek, yükleme saati yaklaşınca yola çıkacaktı. Ada da bütün mevsim dayansın diye çizelgeyi kalın bir kartona basmıştı.\n\nLiman sorumlusu parmağını ilk beyaz kareye koydu. “Burası ayrılmış,” dedi. Sonra ikinci kareye dokundu. “Burası da öyle.” Bir araba kapıya gelene kadar karesi beyaz kalıyor, araba gelince görevli kareyi mavi tebeşirle boyuyordu. İlk iki arabanın sahibi tepelerde meyve yetiştiren bir üreticiydi. Pazartesi sabahı büro açılır açılmaz dört yer birden ayırtmıştı. En az iki araba getireceğinden emindi. Geri kalan ikisine ihtiyacı olup olmayacağı, gece boyunca ne kadar meyvenin olgunlaşacağına bağlıydı.\n\nMina salı günü yer ayırtmak istediğinde bütün saatler dolmuştu. Yine de gelmeyen biri olursa onun yerine geçme umuduyla sokakta bekleyebilirdi. İşin tuhaf yanı, yeni kurala göre tayfalar, sırası geldiğinde kapıda olmayan arabaya on dakikanın tamamını tanımak zorundaydı. Bir arabanın yeri resmen boşa çıktığında bir sonraki arabanın yükleme saati başlamış oluyordu. Sokakta bekleyenlerden birine ancak başka bir arabanın yükü beklenenden çok daha kısa sürede boşaltılırsa arada sıra gelebiliyordu.\n\nAkşamki toplantıda bir tüccar, her sabah ilk dört sırayı satın almayı önerdi. Ödeyeceği parayla merdivenlerde çalışacak bir kişi daha tutulabilirdi. Çilek yetiştiren bir kadın, deposu ağzına kadar dolu olduğu günlerde de bu sıraları isteyip istemeyeceğini sordu. Tüccar bir süre düşündü. Bir müşteri arayıp mal isteyebilir diye o günlerde de sıraları elinde tutacağını söyledi. Salonun arkasından bir kahkaha yükseldi. Tepelerdeki meyve üreticisi, tüccarın ne demek istediğini gayet iyi anladığını gösteren bir ifadeyle başını sallıyordu.\n\nDeniz cebinden yedek bir çizelge çıkarıp ters çevirdi. On iki daire çizdi, ardından her daireyi ortadan ikiye böldü. Sol tarafa o saati ayırtan kişinin adı yazılacaktı. Araba kapıya gelip yüklemeye hazır olduğunda görevli dairenin sağ tarafına bir işaret koyacaktı. Her dilimin başında tayfalar, adı yazılı araba hazırsa onu rampaya alacaktı. Hazır değilse yedek listedeki ilk araba bir dakika bile beklemeden güverteye çıkabilecekti. Bunu deneyebilmek için bir kutu tebeşir yeterliydi.\n\nNehrin öbür yakasından peynir getiren bir kadın söz istedi. Yüksek direkli tekneler geçerken köprü açılıyor, sürücüler bunu ancak birkaç dakika önceden öğreniyordu. Yükleme saati geldiğinde adının yanında o işareti görebilmek için evden yarım saat daha erken çıkması gerekecekti. Eski kuyruk bu kez köprüye giden yolda oluşacaktı. Mina elindeki kalemi masaya bıraktı. O ana kadar yeni düzenin işe yarayıp yaramadığını anlamak için öğlen sokakta kaç araba kaldığını saymayı düşünüyordu.\n\nİki hafta boyunca pazarın kurulduğu sabahlarda iki düzeni dönüşümlü olarak uygulamaya karar verdiler. Pazar haftada üç sabah kuruluyordu. Böylece her iki düzeni de üçer kez deneme fırsatı bulacaklardı. Deniz her sabah rampadan geçen yükleri sayacak, rampanın kaç dakika boş kaldığını kaydedecekti. Mina ise her sabah birkaç üreticiye evden ne zaman çıktıklarını ve yüklerini saat kaçta boşalttıklarını soracaktı. Bir süredir pazara uğramayan üreticilerin çiftliklerine de gidecekti. Kuyruk kısalmışsa bunun nedeni herkesin işini çabucak bitirmesi de olabilirdi, bazı üreticilerin artık limana gelmekten vazgeçmesi de.\n\nErtesi pazartesi Ada kolunun altında bir tomar yeni kartla geldi. Her kartın kenarında hava durumunu, suların en yüksek düzeye ulaştığı saati ve köprüdeki gecikmeleri kaydetmek için yer bırakmıştı. İki haftanın sonunda ellerinde karşılaştırabilecekleri ancak birkaç sabah olacaktı. Daha ilk zil çalmadan peynir getiren kadın arabasını kapının önüne çekti. Yedek listeyle ilgili bir sorusu vardı. Bir komşusu adına da sıraya girebilir miydi? Ada kartlardan birini ters çevirdi ve yazmaya başladı.",
      "skills": "IM",
      "quiz": [
        [
          "Sokakta bekleyen arabalar varken rampa neden boş kalabiliyordu?",
          "Tayfalar ayrılan yeri on dakika boyunca tutuyordu",
          "Her yükleme saatinden önce köprü açılıyordu",
          "Fazladan gelen arabalar için ikinci rampa gerekiyordu"
        ],
        [
          "Mina’nın yeni yöntemi, öğlen arabaları saymaya göre hangi ek bilgiyi sağlar?",
          "Başka yerdeki bekleyişleri ve gelmeyen üreticileri gösterir",
          "İlk sıraları satın almak isteyen tüccarları belirler",
          "Çizelgenin kaç kişi tarafından okunduğunu gösterir"
        ]
      ],
      "notes": [
        "Gelmeyen bir arabanın hakkı ancak sürenin tamamı dolunca sona erdiği için o aralıkta başka bir araba geçemiyordu.",
        "Evden çıkış saatlerini sormak ve gelmeyenleri ziyaret etmek, sokaktaki arabaları sayarken gözden kaçan maliyetleri ortaya çıkarabilir."
      ],
      "prompts": [
        "Denemeden önce tahtadaki bir karenin beyaz kalması ne anlama geliyordu?",
        "Bir üreticinin kullanmayı beklediğinden daha fazla yer ayırtması kendi açısından neden mantıklıydı?",
        "Köprünün açılması, yeni kuralın dışarıdan ne kadar başarılı göründüğünü nasıl etkileyebilir?",
        "Gelgit saatlerinin farklı olduğu sabahlarda iki düzeni karşılaştırmak için neleri kaydederdin?",
        "Üreticilerin komşuları adına yedek listeye yazılmasına izin verir miydin ve sonucunu nasıl değerlendirirdin?"
      ],
      "objective": "Kısıtlı zamanı adil paylaştıracak bir düzen kurup değerlendir"
    }
  ]
};
if (typeof module !== 'undefined') module.exports = economicsCourse;
