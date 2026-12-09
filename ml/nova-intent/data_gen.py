import os, random, json, time
random.seed(7)
LABELS=["chat","time","weather","route","image","presentation","code"]
CITY={"en":["Chennai","Madurai","Coimbatore","Goa","Bengaluru","Mumbai","Delhi","Hyderabad","Kochi","Trichy","Pune","Kolkata","Salem","Mysuru"],
"ta":["சென்னை","மதுரை","கோயம்புத்தூர்","கோவா","பெங்களூரு","மும்பை","டெல்லி","திருச்சி","சேலம்","கொச்சி","Chennai","Goa"],
"hi":["चेन्नई","मदुरै","गोवा","बेंगलुरु","मुंबई","दिल्ली","हैदराबाद","पुणे","कोलकाता","जयपुर","Delhi","Goa"],
"rom":["Chennai","Madurai","Coimbatore","Goa","Bengaluru","Mumbai","Delhi","Hyderabad","Kochi","Pune"]}
OBJ={"en":["a cat on a sofa","a sunset over the sea","a futuristic city","a robot","a mountain lake","a dragon","a red sports car","a coffee shop logo"],
"ta":["சூரிய அஸ்தமனம்","பூனை","கடற்கரை","மலை","ரோபோ","கோவில்","cat","logo"],
"hi":["सूर्यास्त","बिल्ली","समुद्र तट","पहाड़","रोबोट","मंदिर","cat","logo"],
"rom":["cat","sunset","robot","mountain","temple","logo","car","beach"]}
TOP={"en":["climate change","artificial intelligence","cyber security","solar energy","digital marketing","healthy eating","space exploration","blockchain"],
"ta":["காலநிலை மாற்றம்","செயற்கை நுண்ணறிவு","AI","சைபர் பாதுகாப்பு","சூரிய ஆற்றல்","விண்வெளி","blockchain","education"],
"hi":["जलवायु परिवर्तन","कृत्रिम बुद्धिमत्ता","AI","साइबर सुरक्षा","सौर ऊर्जा","अंतरिक्ष","blockchain","education"],
"rom":["AI","climate change","cyber security","solar energy","space","blockchain","education","robotics"]}
LANG=["Python","JavaScript","Java","C++","SQL","React","Node.js"]
TASK=["reverse a string","sort a list","find prime numbers","read a CSV file","make a login form","connect to a database","calculate factorial","build a calculator"]
CON={"en":["photosynthesis","gravity","blockchain","machine learning","inflation","democracy","black holes","the internet"],
"ta":["ஈர்ப்பு விசை","ஒளிச்சேர்க்கை","பணவீக்கம்","இணையம்","ஜனநாயகம்","கருந்துளை","blockchain","AI"],
"hi":["गुरुत्वाकर्षण","प्रकाश संश्लेषण","महंगाई","इंटरनेट","लोकतंत्र","ब्लैक होल","blockchain","AI"],
"rom":["gravity","photosynthesis","inflation","internet","democracy","AI","blockchain","black hole"]}
T={
"en":{
"time":["what time is it","tell me the current time","time now?","what's the time in {c}","current time in {c} with seconds","what is today's date and time","exact time right now please","what is the time"],
"weather":["what is the weather","weather in {c}","is it going to rain in {c} today","current temperature in {c}","how hot is it in {c}","do I need an umbrella in {c}","humidity in {c} now","what's the weather like today"],
"route":["{c} to {d}","distance from {c} to {d}","how far is {d} from {c}","how many hours from {c} to {d} by car","plan a trip from {c} to {d}","what should I carry for a {c} to {d} road trip","how many km between {c} and {d}","best way to travel {c} to {d}"],
"image":["generate an image of {o}","draw a picture of {o}","create a realistic image of {o}","make me a poster with {o}","paint {o} in watercolor style","I want a photo of {o}","create artwork of {o}"],
"presentation":["make a presentation on {p}","create slides about {p}","prepare a PPT for {p}","give me a 10 slide deck on {p}","slide outline for {p}","I need a seminar presentation about {p}"],
"code":["write a {l} program to {k}","give me {l} code to {k}","how to {k} in {l}","fix this error in my code","write a function to {k}","explain this code","create a {l} script to {k}","debug my {l} code"],
"chat":["what is {w}","explain {w} simply","tell me a joke","how are you","give me tips to study better","what is the capital of France","suggest a movie to watch","hello","thanks a lot","write a poem about friendship","why is the sky blue","who invented the telephone"]},
"ta":{
"time":["இப்போ நேரம் என்ன","தற்போதைய நேரம் சொல்லு","{c} இல் இப்போது மணி என்ன","இப்போ எத்தனை மணி","சரியான நேரம் வினாடிகளுடன் சொல்லுங்கள்","இன்றைய தேதி மற்றும் நேரம் என்ன","இப்போ டைம் என்ன"],
"weather":["இன்று {c} வானிலை என்ன","{c} இல் மழை பெய்யுமா","இப்போது {c} வெப்பநிலை எவ்வளவு","வானிலை எப்படி இருக்கு","{c} இல் வெயில் அதிகமா","குடை எடுத்துட்டு போகணுமா","இன்னைக்கு {c} ல weather எப்படி"],
"route":["{c} இருந்து {d} எவ்வளவு தூரம்","{c} முதல் {d} வரை எத்தனை கிலோமீட்டர்","{c} இல் இருந்து {d} போக எத்தனை மணி நேரம்","{c} to {d} பயண திட்டம் சொல்லுங்கள்","{c} இருந்து {d} செல்ல என்ன தேவை","{c} to {d}"],
"image":["{o} படம் வரைந்து தா","{o} இன் படத்தை உருவாக்கு","ஒரு {o} படம் ஜெனரேட் பண்ணு","{o} லோகோ உருவாக்கு","{o} போஸ்டர் இமேஜ் வேணும்"],
"presentation":["{p} பற்றி ஒரு பிரசன்டேஷன் தயார் செய்","{p} க்கு PPT ஸ்லைடுகள் உருவாக்கு","{p} பற்றி 10 ஸ்லைடு வேண்டும்","{p} பத்தி ஸ்லைடு ரெடி பண்ணு"],
"code":["{k} செய்ய {l} கோடு எழுது","{l} இல் {k} program வேண்டும்","என் கோடில் உள்ள பிழையை சரி செய்","இந்த கோடை விளக்கு","{l} code எழுதிக் கொடு"],
"chat":["{w} என்றால் என்ன","எளிமையாக விளக்கு: {w}","எப்படி இருக்கீங்க","ஒரு ஜோக் சொல்லு","படிக்க டிப்ஸ் கொடு","வணக்கம்","நன்றி","நட்பு பற்றி ஒரு கவிதை எழுது","{w} பற்றி சொல்லு"]},
"hi":{
"time":["अभी क्या समय हुआ है","वर्तमान समय बताओ","{c} में अभी कितने बजे हैं","अभी कितना बजा है","सेकंड के साथ सही समय बताइए","आज की तारीख और समय क्या है"],
"weather":["आज {c} का मौसम कैसा है","{c} में बारिश होगी क्या","अभी {c} का तापमान कितना है","मौसम कैसा है","{c} में कितनी गर्मी है","क्या छाता ले जाना चाहिए"],
"route":["{c} से {d} की दूरी कितनी है","{c} से {d} तक कितने किलोमीटर","{c} से {d} जाने में कितने घंटे लगेंगे","{c} से {d} की यात्रा की योजना बताओ","{c} से {d} जाने के लिए क्या-क्या चाहिए","{c} to {d}"],
"image":["{o} की तस्वीर बनाओ","{o} का चित्र जनरेट करो","एक {o} की फोटो बना दो","{o} का लोगो बनाओ","{o} वाला पोस्टर इमेज चाहिए"],
"presentation":["{p} पर प्रेजेंटेशन बनाओ","{p} के लिए PPT स्लाइड तैयार करो","{p} पर 10 स्लाइड चाहिए","{p} पर स्लाइड्स बना दो"],
"code":["{k} के लिए {l} कोड लिखो","{l} में {k} का प्रोग्राम दो","मेरे कोड की गलती ठीक करो","यह कोड समझाओ","{l} code लिख दो"],
"chat":["{w} क्या है","{w} आसान भाषा में समझाओ","आप कैसे हैं","एक चुटकुला सुनाओ","पढ़ाई के लिए सुझाव दो","नमस्ते","धन्यवाद","दोस्ती पर एक कविता लिखो","{w} के बारे में बताओ"]},
"rom":{
"time":["ippo mani enna","time evlo achu","current time sollu","abhi samay kya hai","kitne baj gaye","what is the time ippo"],
"weather":["{c} la weather epdi irukku","inniki mazhai varuma {c}la","{c} ka mausam kaisa hai","aaj {c} mein baarish hogi kya","{c} weather today"],
"route":["{c} la irundhu {d} evlo km","{c} to {d} poga evlo neram aagum","{c} se {d} kitni door hai","{c} se {d} jaane mein kitne ghante lagenge","{c} to {d} distance"],
"image":["{o} padam varaindhu kudu","{o} image generate pannu","{o} ki tasveer banao","{o} ka image generate karo","{o} photo create pannu"],
"presentation":["{p} pathi ppt pannu","{p} ku slides ready pannu","{p} par presentation banao","{p} ke liye ppt tayyar karo"],
"code":["{l} la {k} code ezhuthu","en code la error irukku fix pannu","{l} mein {k} ka code likho","mere code mein error hai theek karo"],
"chat":["{w} na enna","epdi irukinga","nandri","{w} kya hai","aap kaise ho","dhanyavaad","vanakkam"]}}
def fill(t,lg):
    c,d=random.sample(CITY[lg],2)
    return t.format(c=c,d=d,o=random.choice(OBJ[lg]),p=random.choice(TOP[lg]),l=random.choice(LANG),k=random.choice(TASK),w=random.choice(CON[lg]))
def noise(s):
    r=random.random()
    if r<0.15: s=s.lower()
    elif r<0.25 and len(s)>8:
        i=random.randrange(1,len(s)-1); s=s[:i]+s[i+1:]
    elif r<0.35: s=s+random.choice([" please","?","!"," ."])
    return s
train=[]
for lg in T:
    for lab in LABELS:
        seen=set()
        for _ in range(400):
            s=noise(fill(random.choice(T[lg][lab]),lg))
            if s not in seen: seen.add(s)
            if len(seen)>=70: break
        train+= [{"text":s,"label":lab,"lang":lg} for s in seen]
random.shuffle(train)
TEST={
"en":[("Can you help me understand how vaccines work?","chat"),("Suggest a good book for a long train journey","chat"),("Hey, got the exact time right now?","time"),("Which time is it in London at the moment","time"),("Will I need a jacket in Ooty tonight?","weather"),("How's the sky looking over Madurai today","weather"),("I'm driving from Salem to Kanyakumari, how long will it take?","route"),("Bus or train from Chennai to Bangalore, which is faster and how far?","route"),("Could you sketch a dragon flying over a castle","image"),("I need a poster image with a lion and neon colors","image"),("I have a seminar tomorrow on cyber security, prepare the slides","presentation"),("Need a short deck about renewable energy for my class","presentation"),("My for loop prints the wrong output, can you debug it","code"),("Show me how to create a REST API with express","code")],
"ta":[("மனித உடலில் எத்தனை எலும்புகள் இருக்கு","chat"),("படிப்பில் கவனம் செலுத்த என்ன செய்யலாம்","chat"),("இப்போ சரியா எவ்வளவு மணி ஆகுது","time"),("இந்த நிமிடத்தின் நேரத்தை வினாடியோட சொல்லு","time"),("ஊட்டியில இன்னைக்கு ராத்திரி குளிரா இருக்குமா","weather"),("மதுரையில இப்போ வெயில் எப்படி இருக்கு","weather"),("சேலத்துல இருந்து கன்னியாகுமரி போக எவ்வளவு நேரம் ஆகும்","route"),("சென்னையிலிருந்து பெங்களூரு எத்தனை கிலோமீட்டர்","route"),("கோட்டை மேல பறக்கற டிராகன் படம் வரைஞ்சு கொடு","image"),("சிங்கம் இருக்கற போஸ்டர் இமேஜ் வேணும்","image"),("நாளைக்கு சைபர் செக்யூரிட்டி பத்தி செமினார், ஸ்லைடு தயார் பண்ணு","presentation"),("என் வகுப்புக்கு புதுப்பிக்கத்தக்க ஆற்றல் பத்தி ஒரு PPT வேணும்","presentation"),("என் ஃபார் லூப் தப்பான வெளியீடு தருது, சரி பண்ணு","code"),("எக்ஸ்பிரஸ்ல REST API எப்படி உருவாக்குறது கோடு காட்டு","code")],
"hi":[("मानव शरीर में कितनी हड्डियाँ होती हैं","chat"),("पढ़ाई में ध्यान लगाने के लिए क्या करूँ","chat"),("अभी ठीक-ठीक कितने बज रहे हैं","time"),("इस पल का समय सेकंड समेत बताओ","time"),("ऊटी में आज रात ठंड रहेगी क्या","weather"),("मदुरै में अभी धूप कैसी है","weather"),("सेलम से कन्याकुमारी पहुँचने में कितना समय लगेगा","route"),("चेन्नई से बेंगलुरु कितने किलोमीटर है","route"),("किले के ऊपर उड़ते ड्रैगन की तस्वीर बना दो","image"),("शेर वाला नियॉन पोस्टर इमेज चाहिए","image"),("कल साइबर सुरक्षा पर सेमिनार है, स्लाइड्स तैयार कर दो","presentation"),("मेरी क्लास के लिए नवीकरणीय ऊर्जा पर एक PPT चाहिए","presentation"),("मेरा फॉर लूप गलत आउटपुट दे रहा है, ठीक करो","code"),("एक्सप्रेस में REST API बनाने का कोड दिखाओ","code")],
"rom":[("oru joke sollu","chat"),("ek chutkula sunao","chat"),("ippo time enna","time"),("abhi kitne baje hain","time"),("chennai la inniki mazhai varuma","weather"),("delhi mein aaj mausam kaisa hai","weather"),("madurai to chennai evlo dhooram","route"),("mumbai se goa kitne km hai","route"),("oru poonai padam vara ithu","image"),("ek billi ki photo bana do","image"),("AI pathi oru ppt ready pannu","presentation"),("climate change par ppt bana do","presentation"),("python la prime number code ezhuthu","code"),("python mein list sort karne ka code do","code")]}
test=[{"text":t,"label":l,"lang":lg} for lg,v in T.items() if False] 
test=[{"text":t,"label":l,"lang":lg} for lg,v in TEST.items() for t,l in v]
tr_texts={x["text"] for x in train}; assert not any(x["text"] in tr_texts for x in test)
print("train",len(train),"test",len(test),flush=True)
