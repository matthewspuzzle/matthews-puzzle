// Welcome-screen splash lines, "English|繁體中文", 2 to 7 English words each.
const LINES = `
a very literal maze puzzle|一個非常照字面的迷宮謎題
Nice weather, eh?|天氣不錯，對吧？
Mind the door.|小心那扇門。
Please do not kick it.|拜託別踢它。
Knock first. Always.|永遠先敲門。
The door has feelings.|門也是有感情的。
Words are heavy. Lift carefully.|字很重，輕拿輕放。
Punctuation comes along for the ride.|標點會跟著一起走。
Read it literally.|照字面讀就對了。
Have you tried looking?|你有看一看嗎？
The wall says no.|牆說不行。
Left, probably.|大概是左邊。
No, the other left.|不，是另一個左邊。
You are here. Somewhere.|你在這裡。某處。
Every exit is an entrance.|每個出口都是入口。
Pigeons do their best.|鴿子盡力了。
Coo means maybe.|咕咕的意思是也許。
Now with more bricks.|磚塊大增量。
Hand-placed pixels inside.|內含手工擺放像素。
Black, white, and stubborn.|黑白分明又固執。
Two plus two awaits.|二加二在等你。
Carry the one.|記得進位。
Zero is very patient.|零很有耐心。
Try not to divide by it.|別拿它當除數。
An inch is 2.54 centimetres.|一英寸是 2.54 公分。
Units matter. Ask any astronaut.|單位很重要，問太空人。
Measure twice, answer once.|量兩次，答一次。
Borrow a number. Return it.|借個位，記得還。
Infinity is closed today.|無限大今日公休。
Seven ate nine, allegedly.|據說七把九吃了。
Petrichor, anyone?|聞到雨後泥土香了嗎？
Defenestration: not an option here.|丟出窗外？這裡沒窗。
Sonder: everyone has a maze.|眾生各有各的迷宮。
Susurrus of turning pages.|翻頁的沙沙聲。
Apricity: warmth of winter sun.|冬日暖陽最可愛。
Crepuscular and proud.|晨昏出沒，理直氣壯。
Bumfuzzled? Read the wiki.|一頭霧水？翻翻百科。
Collywobbles are perfectly normal.|肚子裡七上八下很正常。
Absquatulate through the exit.|從出口溜之大吉。
Widdershins also works.|逆時針走也行。
Deasil does it.|順時針走走看。
Lollygagging is permitted.|歡迎摸魚。
Kerfuffle at the typewriter.|打字機前一陣騷動。
Snollygoster-free since day one.|自始至終沒有政客。
Gobbledygook not accepted.|恕不接受胡言亂語。
Skedaddle responsibly.|開溜請有分寸。
Flibbertigibbet at large.|話匣子在逃中。
Nudiustertian means two days ago.|大前天之前是哪天？
Overmorrow, perhaps.|後天再說吧。
Ereyesterday was fine too.|前天也不錯。
Sesquipedalian words cost extra.|長單字另外收費。
Borborygmus detected. Snack?|肚子叫了，吃點心？
Phosphenes not included.|不附贈眼冒金星。
Tittle: the dot on i.|i 上那一點有名字。
Aglet appreciation society.|鞋帶頭鑑賞協會。
Interrobang: asking and shouting.|又問又喊的標點。
Ampersand & friends.|＆ 和它的朋友們。
Ineffable, yet typeable.|難以言喻，但打得出來。
Vellichor in the book pile.|舊書店的淡淡鄉愁。
Zemblanity is not serendipity.|倒楣不是緣分。
Serendipity has entered the maze.|好運走進了迷宮。
Ultracrepidarians, kindly hush.|外行指導內行，噓。
Quire: 24 sheets of paper.|一刀紙有幾張？
Sphairistike was early tennis.|網球原本不叫網球。
Jentacular means breakfast-related.|早餐吃了沒？
Ask the nearest librarian.|問問最近的圖書館員。
Books know things.|書懂很多。
Footnotes welcome.¹|歡迎註腳。¹
Spoiler: there is a door.|劇透：有一扇門。
Doors: humanity's thinnest walls.|門：最薄的牆。
This maze has been swept.|迷宮剛掃過地。
Dust bunnies remain neutral.|灰塵兔保持中立。
The floor is just floor.|地板就只是地板。
Bricks all the way down.|磚塊底下還是磚塊。
Lost is a direction.|迷路也是一種方向。
Follow the left wall. Or don't.|靠左走，或不要。
Theseus brought string.|忒修斯有帶線。
The Minotaur is on holiday.|牛頭人休假中。
Ariadne says hi.|阿里阿德涅向你問好。
Right turns are underrated.|右轉被低估了。
Dead ends build character.|死路磨練心志。
Cul-de-sac sounds fancier.|「囊底路」比較文雅。
The long way counts.|繞遠路也算數。
Retrace your steps.|沿原路走走。
Breadcrumbs sold separately.|麵包屑另售。
Map not to scale.|地圖未按比例。
North is up, usually.|上面通常是北。
Compass says: keep going.|指南針說：繼續走。
Your sprites await orders.|精靈們等候指示。
Looker sees. Feeler feels.|看的看，摸的摸。
Forgetter forgot something.|遺忘精靈忘了東西。
Rememberer remembers you.|記憶精靈記得你。
Kicker needs a hobby.|踢踢精靈該培養嗜好。
Knocker is very polite.|敲敲精靈很有禮貌。
Mover wants a stroll.|走走精靈想散步。
Answerer speaks when marked.|標記了才回答。
Adder, not the snake.|加法精靈，不是蛇。
Eight slots, choose wisely.|八格記憶，慎選。
Thirty tries. No pressure.|三十次，別緊張。
Scripts save tiny legs.|寫腳本，省腳力。
Drag, drop, ponder.|拖一拖，想一想。
Press Q to let go.|按 Q 學會放手。
Esc: the other exit.|Esc：另一個出口。
Turn it off and on.|關掉再開看看。
Have you saved? We have.|存檔了嗎？我們幫你存了。
Your hat is safe here.|你的帽子很安全。
Fashion first, maze second.|先穿搭，再走迷宮。
That scarf suits you.|那條圍巾很適合你。
Top hat, top thinking.|高禮帽，高智商。
A crown changes nothing. Wear it.|王冠沒用，但要戴。
Very long scarf, very safe.|超長圍巾，超有安全感。
Beanie weather, maybe.|也許是毛帽天。
Glasses: plus one wisdom.|眼鏡：智慧加一。
Capes have no known drawbacks.|披風暫無已知缺點。
Dress for the dead end.|盛裝迎接死路。
Drink some water.|喝口水吧。
Unclench your jaw.|放鬆你的下巴。
Sit up a little.|坐直一點點。
Blink. You're welcome.|眨眨眼，不客氣。
Stretch those wrists.|動動手腕。
Take a deep breath.|深呼吸一下。
You're doing fine.|你做得很好。
Hello again, you.|嗨，又是你。
Good to see you.|很高興見到你。
Kettle's on.|水燒上了。
Fancy a biscuit?|要來塊餅乾嗎？
Have you eaten yet?|吃飽了沒？
Tea goes well with mazes.|迷宮配茶剛剛好。
Coffee: liquid perseverance.|咖啡：液態毅力。
Bubble tea break?|喝杯珍奶休息一下？
Pineapple bun energy.|菠蘿麵包的力量。
There is no pineapple inside.|菠蘿麵包沒有菠蘿。
Sun cake contains no sun.|太陽餅裡沒太陽。
Dumplings solve most things.|水餃能解決多數問題。
Toast lands butter-side down.|吐司總是奶油面朝下。
Soup is a warm idea.|熱湯是個好主意。
Mango season, hopefully.|希望是芒果季。
Cheese improves the maze.|老鼠表示：需要起司。
Honey never really spoils.|蜂蜜幾乎不會壞。
Bananas are technically berries.|香蕉其實算莓果。
Strawberries technically are not.|草莓反而不算。
Octopuses have three hearts.|章魚有三顆心。
Wombats make cube poop.|袋熊大便是方的。
Sea otters hold hands.|海獺會牽手睡覺。
Crows remember faces.|烏鴉記得人臉。
Snails take the scenic route.|蝸牛走風景路線。
A group: parliament of owls.|一群貓頭鷹叫「議會」。
Flamingos stand like it's nothing.|紅鶴單腳站很從容。
Cats approve of boxes.|貓咪認可紙箱。
Dogs would kick nothing.|狗狗絕不踢門。
Tardigrades would survive this.|水熊蟲撐得過去。
Ants rarely need maps.|螞蟻很少看地圖。
Frogs sit on answers.|井底之蛙也看天。
Geese are not invited.|鵝不在受邀名單。
Somewhere, a capybara relaxes.|某處有隻水豚很放鬆。
The moon is leaving, slowly.|月亮正在慢慢遠離。
Venus spins the wrong way.|金星是倒著轉的。
Saturn would float, theoretically.|理論上土星浮得起來。
Light from the sun: eight minutes.|陽光走了八分鐘才到。
Look up sometime.|有空抬頭看看。
Clouds weigh quite a lot.|雲其實很重。
Is it raining yet?|下雨了沒？
Bring an umbrella, maybe.|也許帶把傘。
Socks and sandals weather?|今天適合襪子配涼鞋？
Humid with a chance of riddles.|潮濕，局部有謎題。
Forecast: mostly puzzles.|預報：多謎時晴。
Fog of thought, clearing.|腦霧逐漸散去。
Typhoon day? Stay in.|颱風天就待在家。
Snow day logic.|下雪天的邏輯。
Sunscreen, even when cloudy.|陰天也要防曬。
Is that thunder or bricks?|是打雷還是磚頭？
Monday-proof since forever.|不怕星期一。
Friday feeling, any day.|天天都像星期五。
It's always puzzle o'clock.|現在是解謎時間。
Later is a time too.|晚點也是一種時間。
Time flies. Pigeons too.|光陰似箭，鴿子也是。
Tomorrow you'll be wiser.|明天的你更聰明。
Yesterday's maze, today's hallway.|昨日迷宮，今日走廊。
Patience, then more patience.|耐心，再多一點耐心。
Slow is smooth.|慢就是穩。
Small steps still count.|小步也是步。
Think, then walk.|想好再走。
Walk, then think. Also valid.|邊走邊想也行。
Curiosity opened more doors.|好奇心開過更多門。
Wrong answers are data.|答錯也是資料。
Nobody saw that.|沒人看到啦。
Almost had it.|差一點點。
Plot twist: more walls.|劇情反轉：更多牆。
Easier said than walked.|說比走容易。
Simple, not easy.|簡單，但不容易。
Obvious in hindsight.|事後看很明顯。
The clue was there.|線索一直都在。
Check behind the obvious.|看看顯而易見的背後。
Words, words, words.|字、字、還是字。
Spaces separate. Nothing else does.|只有空格能分開詞。
Commas cling on.|逗號黏得很緊。
That period is yours now.|那個句號歸你了。
Question marks tag along?|問號也跟來了？
Semicolons; fashionably late.|分號；姍姍來遲。
The Oxford comma stays.|牛津逗號留下。
Typos build character.|錯字也有個性。
Ink smells like decisions.|墨水聞起來像決定。
Ding! End of line.|叮！到行尾了。
Carriage, returned.|打字滑架歸位。
No autocorrect here. Good luck.|沒有自動校正，保重。
The quick brown fox passed.|快速棕狐剛路過。
Sphinx of black quartz approves.|黑石英獅身人面像認可。
Paper remembers everything.|紙什麼都記得。
Draw a little something.|畫點什麼吧。
Your doodle is art.|你的塗鴉就是藝術。
Origami not yet supported.|暫不支援摺紙。
Mind the paper cuts.|小心被紙割傷。
Pigeon mail: proudly unhurried.|飛鴿傳書，慢慢來。
Air mail, very literally.|名副其實的航空信。
Feed your local imagination.|餵養你的想像力。
Imagination: batteries not required.|想像力免裝電池。
Made of ones and zeros.|由一和零組成。
No pixels were harmed.|沒有像素受傷。
Few doors were harmed.|只有少數門受傷。
Runs on curiosity.|以好奇心驅動。
Gluten-free maze.|本迷宮不含麩質。
Contains traces of logic.|含有微量邏輯。
May contain riddles.|可能含有謎語。
Some assembly required.|需要自行組裝。
Batteries of wit required.|請自備機智。
Terms and conditions: be nice.|使用條款：要友善。
Now in Traditional Chinese!|也有英文版喔！
Sounds better with sound.|開聲音更好玩。
Try inverting the colours.|試試黑白反轉。
Retro, like your calculator.|復古得像老計算機。
One bit, many feelings.|一位元，百感交集。
Pixel perfect, mostly.|像素完美，大致上。
Square by design.|方方正正，刻意的。
Curves are not allowed.|禁止曲線。
Corners everywhere. Mind your elbows.|到處是角，小心手肘。
Old school, new puzzle.|老派畫風，新鮮謎題。
Insert coin? No need.|投幣？免了。
Player one, ready?|一號玩家，準備好了嗎？
Press start on life.|人生也按開始鍵。
Side quest: hydrate.|支線任務：喝水。
Achievement pending: patience.|成就解鎖中：耐心。
Boss level: the door.|魔王關：那扇門。
New game, same bricks.|新遊戲，舊磚塊。
Speedrunners, please wipe your feet.|速通玩家請擦腳。
Legally distinct labyrinth.|合法的另一座迷宮。
Certified kick-averse.|反踢門認證。
Door insurance not included.|不含門的保險。
Hinges appreciate kindness.|鉸鏈喜歡溫柔。
Ajar is not a jar.|門半開，不是罐子。
When is a door not?|門何時不是門？
Open sesame didn't work.|芝麻開門沒有用。
Friend, speak and enter.|朋友，說出來就進去。
Knock knock. Who's there?|叩叩。是誰？
The key is thinking.|鑰匙是思考。
Exit, pursued by a pigeon.|退場，後有鴿子追。
To kick, or not to kick.|踢或不踢，是個問題。
I think, therefore I maze.|我思故我迷。
All roads lead to walls.|條條大路通牆壁。
A journey begins with Mover.|千里之行，始於走路。
Look before you kick.|三思而後踢。
Where there's a wall, detour.|山不轉路轉。
Haste makes dead ends.|欲速則不達。
Practice makes passage.|熟能生巧，巧能過關。
Keep calm and count.|保持冷靜，繼續數。
Stay curious, stranger.|保持好奇，旅人。
Lovely day for thinking.|今天很適合動腦。
How's your day going?|今天過得如何？
Missed you. Sort of.|有點想你。
The maze missed you too.|迷宮也想你了。
Wave at the pigeons.|跟鴿子揮揮手。
Say hi to Matthew.|跟 Matthew 打聲招呼。
Hand-crafted confusion.|手工製作的困惑。
Organic, free-range puzzles.|有機放養謎題。
Freshly baked bricks.|新鮮出爐的磚塊。
Mildly perplexing since level one.|第一關起微微燒腦。
Brain warm-up in progress.|大腦暖機中。
Neurons, assemble!|腦細胞，集合！
Think inside the box.|框內思考。
Outside the box: more maze.|框外還是迷宮。
It's bigger on paper.|紙上看起來比較大。
You can count on fingers.|用手指數也可以。
43,721 is still a lot.|43,721 還是很多。
Six is quite small. Or?|六很小。是嗎？
How did you get here?|你是怎麼到這裡的？
There might be a splash text.|這裡或許有句標語。
You read these? Thank you.|你有在看這些？謝謝。
This one is rather short.|這句挺短的。
Another splash, another wonder.|換一句，多一份驚喜。
Tap me for another.|點我換一句。
This message will self-replace.|本訊息即將自動更換。
Three hundred of us here.|我們一共三百句。
You found a rare one?|抽到稀有款了嗎？
Not the last line.|這不是最後一句。
Night is for sleeping, mostly.|夜晚基本上是用來睡的。
Early bird finds the exit.|早起的鳥兒找到出口。
Leave the light on.|留盞燈吧。
Halfway there is still somewhere.|走到一半也算有進展。
A mountain is patient too.|山也很有耐心。
Rivers never ask for directions.|河流從不問路。
Trees grow without tutorials.|樹長大不用看教學。
Lichen: two friends, one rock.|地衣：兩個朋友一塊石頭。
Moss enjoys the quiet.|苔蘚喜歡安靜。
Hum a small tune.|哼首小曲吧。
Whistle while you wander.|邊逛邊吹口哨。
Today's lucky number: eight.|今日幸運數字：八。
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
