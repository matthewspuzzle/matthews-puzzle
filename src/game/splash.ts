// Welcome-screen splash lines, "English|繁體中文", 2 to 7 English words each.
const LINES = `
a maze puzzle taken quite literally|一個字面上說到做到的迷宮謎題
Pleasant weather, right?|今天天氣挺好吧？
Watch out for that door.|留神那扇門。
Kindly refrain from kicking it.|請別用腳踹它。
Always knock before anything else.|凡事之前先敲門。
That door can get upset.|那扇門會難過的。
Handle heavy words with care.|文字沉重，請小心搬運。
Words bring their punctuation with them.|詞語會帶著標點一起走。
Take every word at face value.|每個字都照原意看。
Did you try a look?|試過用眼睛看了嗎？
The wall has refused.|牆拒絕了你。
Probably to the left.|八成在左邊吧。
I meant your other left.|我說的是另一邊的左。
You are somewhere, right here.|你就在這裡的某個地方。
Each way out leads in somewhere.|出口的另一面就是入口。
The pigeons try very hard.|鴿子們很努力了。
A coo could mean yes.|咕一聲，或許是好。
Extra bricks now included.|現在附贈更多磚塊。
Each pixel placed by hand.|像素顆顆親手擺放。
Stubbornly black and white.|固執地只用黑白。
Two plus two is waiting.|二加二正等著你。
Remember to carry the one.|別忘了進那個一。
Zero can wait all day.|零可以等上一整天。
Avoid using zero as divisor.|除法別用零來除。
One inch equals 2.54 centimetres.|2.54 公分剛好是一英寸。
Ask astronauts why units matter.|單位多重要，太空人最懂。
Check twice before you answer.|開口之前先量兩遍。
If you borrow numbers, repay them.|跟高位借了數，要記得還。
Infinity has taken today off.|無限大今天請假。
Rumour says seven ate nine.|聽說七把九給吞了。
Smell that rain on soil?|雨打泥土的香味，聞到沒？
No windows here for defenestration.|想扔出窗外？這裡沒有窗。
Sonder: every stranger walks a maze.|路上每個人都有自己的迷宮。
Hear the pages rustle softly.|聽，書頁沙沙作響。
Enjoy apricity, the winter sun's warmth.|冬天曬太陽最舒服。
Proudly active at twilight.|我就愛清晨和黃昏。
Feeling bumfuzzled? Try the wiki.|搞不懂？去看看百科。
A case of collywobbles is fine.|緊張到肚子打結很正常。
Absquatulate by way of the exit.|走出口，快閃吧。
Going widdershins works as well.|反時針繞也可以。
Try going deasil.|不妨順時針繞繞看。
Feel free to lollygag.|想慢慢晃也可以。
The typewriter caused a kerfuffle.|打字機那邊鬧哄哄的。
Snollygosters have never been allowed.|投機政客一向不得入內。
We turn gobbledygook away.|亂七八糟的話一概不收。
Please skedaddle with care.|要溜請小心。
A flibbertigibbet is on the loose.|有個多嘴鬼跑出來了。
Nudiustertian: from the day before yesterday.|前天的事，叫得出名字嗎？
Maybe the day after tomorrow.|後天再看看吧。
The day before yesterday was nice.|大前天其實也不賴。
Sesquipedalian words carry a surcharge.|字太長要加價喔。
I heard borborygmus. Hungry?|咕嚕聲耶，餓了嗎？
Seeing stars costs extra.|眼冒金星要另外算。
The dot over i: tittle.|小寫 i 的點有自己的名字。
The Aglet Admirers Club.|鞋帶尾端愛好者俱樂部。
An interrobang shouts its questions.|驚嘆問號，邊問邊喊。
The ampersand and its pals.|＆ 與它的好夥伴。
Words fail, yet keys work.|說不出口，卻敲得出來。
That book pile smells of vellichor.|聞到舊書的懷念氣味。
Bad luck differs from serendipity.|壞運和巧遇是兩回事。
Lucky chance just walked in.|意外的好運進場了。
Self-appointed experts, please hush.|不懂裝懂的請安靜。
A quire holds 24 sheets.|一刀紙到底幾張？
Tennis began life as Sphairistike.|網球最早有個怪名字。
Jentacular describes things about breakfast.|你吃過早飯了嗎？
Your closest librarian can help.|去請教附近的館員吧。
Books are full of knowledge.|書裡什麼都有。
We accept footnotes.¹|附註照收。¹
Spoiler alert: a door exists.|先透露一下：有門。
A door is a thin wall.|門就是特別薄的牆。
Someone swept this maze recently.|這座迷宮剛打掃過。
The dust bunnies take no side.|灰塵球誰也不幫。
That floor is an ordinary floor.|腳下就是普通地板。
Under the bricks sit more bricks.|磚下面還是磚。
Being lost still counts as direction.|走丟了也是一個方向。
Hug the left wall, or don't.|貼著左牆走，不貼也行。
Theseus remembered his string.|忒修斯記得帶線球。
The Minotaur went on vacation.|牛頭怪放假去了。
Ariadne sends her greetings.|阿里阿德涅托我問好。
Give right turns more credit.|右轉值得更多掌聲。
Dead ends make you tougher.|撞死路會讓人變強。
Cul-de-sac sounds rather posh.|叫「死胡同」不如叫「盡頭巷」。
Long detours still count.|兜遠路也一樣算。
Try walking back the same way.|順著來路倒回去看看。
Breadcrumbs cost extra.|麵包屑要另外買。
This map ignores scale.|本地圖不講比例。
Up usually means north.|地圖上方多半是北。
The compass advises you continue.|羅盤建議你繼續前進。
The sprites are awaiting instructions.|精靈們正等你下令。
Looker looks while Feeler feels.|觀看的看，觸覺的摸。
Forgetter has misplaced something.|遺忘精靈又忘東忘西。
Rememberer still remembers you.|記憶精靈沒忘記你。
Kicker could use a new hobby.|踢踢精靈該找個新興趣。
Knocker has lovely manners.|敲敲精靈非常客氣。
Mover fancies a little walk.|走走精靈想出去逛逛。
Mark something and Answerer speaks.|先標記，回答精靈才開口。
Adder here does sums, no fangs.|這位加法精靈不會咬人。
You get eight slots. Pick carefully.|只有八格，挑著放。
Thirty moves. Take it easy.|三十步而已，放輕鬆。
Scripts spare those little legs.|寫好指令，腿就輕鬆。
Drag it, drop it, think.|拖過去，放下來，再想想。
Tap Q to release it.|想放手就按 Q。
Esc is another way out.|按 Esc 也能脫身。
Try switching it off and on.|重開一次試試。
Saving? Already handled for you.|進度我們已經替你存好。
We keep your hat safe.|帽子幫你保管得好好的。
Get dressed first, then explore.|先打扮，再闖迷宮。
That neckwear looks great on you.|你圍這條很好看。
A tall hat lifts thinking.|帽子高，想法也高。
The crown does nothing. Wear it.|皇冠沒功能，照戴。
An extra long scarf feels safe.|圍巾夠長，心裡就踏實。
Could be wool cap weather.|今天可能適合戴毛帽。
Spectacles add one wisdom point.|戴上眼鏡，智力加一。
Cloaks have no reported downsides.|斗篷目前查無缺點。
Look sharp for dead ends.|走進死路也要體面。
Have a sip of water.|記得喝口水。
Let your jaw relax.|下巴別咬那麼緊。
Straighten your back a bit.|背稍微挺一挺。
Remember to blink. My pleasure.|記得眨眼，不用謝。
Give your wrists a stretch.|手腕轉一轉。
Breathe in nice and deep.|慢慢吸一大口氣。
You are doing well.|你表現得不錯。
Oh, you again. Hello.|哎呀，你回來啦。
Nice to have you here.|見到你真好。
The kettle is heating.|熱水在煮了。
Care for a biscuit?|吃片餅乾嗎？
Did you get some food?|吃過飯了嗎？
Mazes pair nicely with tea.|走迷宮最適合配茶。
Coffee is persistence in a cup.|咖啡就是杯裝的堅持。
Time for bubble tea?|來杯珍珠奶茶嗎？
Powered by pineapple buns.|菠蘿包給你力氣。
Pineapple buns contain no pineapple.|菠蘿包裡找不到菠蘿。
There's no sun in sun cakes.|太陽餅不含太陽。
Most troubles yield to dumplings.|大部分煩惱吃水餃就好。
Toast tends to land buttered-side down.|麵包掉地總是抹醬那面。
Warm soup sounds lovely.|喝碗熱湯不錯。
Here's hoping for mango season.|盼著芒果上市。
A maze improves with cheese.|有起司的迷宮更棒。
Honey can keep almost forever.|蜂蜜放很久也不壞。
Botanists count bananas as berries.|植物學上香蕉是漿果。
Botanists don't count strawberries.|草莓卻不算漿果。
An octopus has three hearts.|章魚擁有三個心臟。
Wombats leave cube-shaped droppings.|袋熊拉出方塊便便。
Sea otters sleep holding paws.|海獺牽著手漂著睡。
Crows can recognise your face.|烏鴉認得你的臉。
Snails prefer the slow, pretty way.|蝸牛偏愛慢慢看風景。
Owls gather in a parliament.|貓頭鷹成群叫作「議會」。
Flamingos balance on one leg easily.|紅鶴金雞獨立超輕鬆。
Boxes have feline approval.|紙箱通過貓咪認證。
A dog would never kick.|狗狗從來不踹東西。
A tardigrade could handle this.|換水熊蟲一定沒事。
Ants seldom consult maps.|螞蟻幾乎不用地圖。
Frogs can perch on answers.|青蛙可能正坐在答案上。
Geese did not get invitations.|大鵝沒收到邀請函。
A capybara is relaxing somewhere.|不知哪裡有水豚在發呆。
The moon drifts slowly away.|月球一年年走遠。
Venus rotates backwards.|金星自轉方向相反。
In theory, Saturn would float.|土星理論上能浮在水上。
Sunlight takes eight minutes here.|陽光八分鐘抵達地球。
Glance at the sky sometime.|找時間抬頭看天。
A cloud is surprisingly heavy.|一朵雲重得嚇人。
Has the rain started?|開始下雨了嗎？
An umbrella might be wise.|出門帶傘比較保險。
Is it a socks-and-sandals day?|涼鞋穿襪子的好日子？
Humid, with riddles likely.|濕度高，可能出現謎語。
Today's outlook is mainly puzzles.|今日氣象：謎題居多。
Your brain fog is lifting.|腦袋的霧正在散開。
Typhoon outside? Stay indoors.|颱風來了別出門。
Think the snow day way.|用停課日的方式思考。
Wear sunscreen under clouds too.|多雲也記得擦防曬。
Was that thunder, or bricks?|剛剛是雷聲還是磚聲？
Mondays have no effect here.|星期一傷不了這裡。
Any day can feel like Friday.|哪天都能當週五過。
The clock says puzzle time.|時鐘指向解謎時刻。
Later also counts as a time.|「等一下」也算個時間。
Time and pigeons both fly.|時間飛逝，鴿子也飛走。
Tomorrow brings a wiser you.|到了明天你會更聰明。
An old maze becomes a hallway.|走熟的迷宮就像走廊。
Be patient, then wait some more.|先耐著性子，再耐一點。
Go slowly and stay smooth.|慢慢來才走得順。
Tiny steps add up.|小步子也算前進。
Think first, then walk.|腳動之前先動腦。
Walking before thinking also works.|先走再想也說得通。
Curious people open more doors.|有好奇心，門開得多。
A wrong answer teaches something.|答錯也能學到東西。
We saw nothing just now.|剛剛那下沒人看見。
You were so close.|就差那麼一點。
Surprise twist: even more walls.|意外發展：牆又變多。
Walking it takes more than saying.|嘴上說比腳走輕鬆。
It's simple, though hard.|道理簡單，做起來難。
Looks obvious after the fact.|回頭看就很清楚。
The hint sat there all along.|提示從頭到尾都擺著。
Peek behind the obvious thing.|明擺著的東西後面瞧瞧。
So many words, words, words.|滿滿都是字啊字。
Only a space splits words.|分開詞語全靠空格。
Commas stick to their words.|逗號死黏著前面的詞。
You now own that period.|句號現在跟你姓了。
Are question marks coming too?|問號也要一起來嗎？
Semicolons; late, with style.|分號；遲到得很優雅。
The Oxford comma remains.|牛津逗號不能刪。
Typos give writing personality.|打錯字才顯得有個性。
Ink has the scent of choices.|墨香像是下定決心。
Ding! You reached the margin.|叮！這行打滿了。
The carriage has come back.|滑架回到原位了。
You type without autocorrect. Good luck.|這裡沒有自動修正，加油。
A quick brown fox went by.|敏捷的棕色狐狸跑過去。
The black quartz sphinx approves.|黑色石英斯芬克斯點頭了。
Paper never forgets a thing.|寫在紙上就忘不掉。
Sketch something small.|隨手畫個小東西。
Your scribble counts as art.|隨便塗也是作品。
Paper folding isn't supported yet.|摺紙功能還沒做。
Beware of paper cuts.|紙邊很利，別割到手。
Pigeon post takes its time.|鴿子送信，急不得。
Airmail in the literal sense.|真正在空中飛的信。
Give your imagination a snack.|給想像力加個點心。
Imagination needs no batteries.|想像力不用裝電池。
Built from zeros and ones.|全靠零跟一組成。
All pixels remain unharmed.|像素全數平安。
Hardly any doors got hurt.|受傷的門寥寥無幾。
Powered by your curiosity.|燃料是你的好奇心。
This maze is gluten-free.|麩質過敏者可放心遊玩。
Logic may be present in traces.|成分內含少許邏輯。
Riddles may be included.|內容物或含謎題。
You assemble some of it.|部分零件請自行組合。
Please bring your own wits.|腦筋請自備。
Our one term: be kind.|唯一條款：好好待人。
Traditional Chinese is available too!|英文版本同樣供應！
Turn sound on for more.|打開聲音更有味道。
Give swapped colours a try.|換成黑白互換試試看。
Calculator-era retro style.|跟舊計算機一樣懷舊。
One bit holds many feelings.|一個位元裝得下千百種心情。
Mostly pixel perfect.|像素大致上很完美。
Squares are a deliberate choice.|方形是故意的。
No curves allowed in here.|這裡不准有弧線。
Sharp corners ahead. Watch your elbows.|四處都有稜角，手肘收好。
An old look, a fresh puzzle.|復古外表，全新難題。
Keep your coin. Play free.|不用投幣，直接玩。
Are you ready, player one?|玩家一號就位了嗎？
Hit start on real life.|現實生活也按下開始。
Side mission: drink water.|支線目標：補充水分。
Patience achievement still loading.|「耐心」成就尚未達成。
The final boss: a door.|大魔王就是一扇門。
Fresh game, familiar bricks.|遊戲重開，磚塊照舊。
Wipe your feet first, speedrunners.|趕時間的玩家也要擦鞋。
A labyrinth, legally its own.|保證原創的迷宮，大概。
Officially against kicking.|官方認證：拒絕踢門。
Doors come uninsured here.|本店的門沒有投保。
Be gentle with the hinges.|對門軸溫柔一點。
An ajar door holds no jam.|虛掩的門裝不了果醬。
When does a door stop being one?|什麼時候門就不算門？
Saying open sesame failed.|喊芝麻開門沒反應。
Say friend, then come in.|說聲「朋友」就請進。
Knock, knock. Who is it?|咚咚，哪位？
Thinking is your key.|動腦就是鑰匙。
Exit, chased by a pigeon.|下台，一隻鴿子追上來。
Should one kick, or refrain?|該不該踢，這是個難題。
I think, so I maze.|我想，故我在迷宮。
Every road meets a wall.|每條路走到底都是牆。
Great journeys start with Mover.|遠行從移動者起步。
Look first, kick later.|先看清楚再出腳。
Meet a wall, go around.|遇牆就繞道。
Rushing leads to dead ends.|走太急反而撞死路。
Practice opens the passage.|多練幾次路就通了。
Stay calm and keep counting.|沉住氣，接著數。
Keep wondering, traveller.|過路人，別停止好奇。
A fine day to think.|天氣好，適合想事情。
How has today treated you?|你今天過得好嗎？
We sort of missed you.|我們有一點想念你。
The maze was missing you.|迷宮一直在等你。
Give the pigeons a wave.|向鴿子打個招呼。
Say hello to Matthew.|替我們向 Matthew 問好。
Confusion, carefully made by hand.|匠人手作的迷惑感。
Free-range, organic puzzles here.|天然放養的謎題。
Bricks straight from the oven.|磚塊剛出窯。
Gently puzzling from level one.|從第一關就有點傷腦。
Your brain is warming up.|腦筋熱身中。
Assemble, my neurons!|神經元全體集合！
Do your thinking inside the box.|就在框框裡想。
Beyond the box lies more maze.|跳出框框，又是迷宮。
It looks larger written down.|寫在紙上顯得更大。
Counting on fingers is allowed.|扳手指算也沒問題。
43,721 remains a big number.|43,721 依舊很可觀。
Six is pretty small. Right?|六不大吧。是吧？
By what route did you arrive?|你是從哪條路過來的？
A splash line may appear here.|這裡也許會冒出一句話。
Thanks for reading these lines.|謝謝你連這種小字都看。
Here is a shortish one.|這一句滿短的。
New line, new bit of wonder.|新的一句，新的小驚喜。
Press me for a new one.|按我看下一句。
This line replaces itself soon.|這句話等等會自己換掉。
We number three hundred lines.|我們這批共有三百句。
Is this a rare one?|這張算稀有嗎？
More lines follow this one.|後面還有好多句。
Nights are mostly for sleep.|晚上多半該睡覺。
Early birds reach the exit.|早起的人先找到出口。
Keep a lamp on.|燈先別關。
Halfway counts as getting somewhere.|走了一半也是有走到。
Mountains also know how to wait.|高山同樣很沉得住氣。
No river stops for directions.|河水從來不找人問路。
Trees need no tutorial to grow.|樹木自己就會長高。
Lichen is two partners sharing rock.|地衣是石頭上的合租室友。
Moss likes things quiet.|青苔偏愛清靜。
Try humming a little song.|隨口哼一段吧。
Wander and whistle a while.|散步時吹吹口哨。
Eight is lucky today.|今天的幸運數字是八。
`;

export const SPLASH: [string, string][] = LINES.trim().split("\n").map((l) => l.split("|") as [string, string]);

// a shuffled bag, so nothing repeats until every line has had its turn
let bag: number[] = [];
export function nextSplash(previous = -1) {
  if (!bag.length) {
    bag = SPLASH.map((_, i) => i).filter((i) => i !== previous);
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
  }
  return bag.pop()!;
}
