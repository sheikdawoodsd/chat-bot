import json, random, numpy as np
exec(open('./data_gen.py').read())   # base templates + first held-out set (test)
# ---- v2: more varied wording for open-ended chat, code and route (the weakest classes in v1) ----
T["en"]["chat"]+=["why do we dream","what is the largest planet","how do airplanes fly","recommend a healthy breakfast","what should I cook today","tell me about the history of {c}","who was Mahatma Gandhi","how many days are in a leap year","motivate me","translate good morning to French","how can I focus on my studies","tell me an interesting fact"]
T["ta"]["chat"]+=["நாம் ஏன் கனவு காண்கிறோம்","மிகப்பெரிய கிரகம் எது","விமானம் எப்படி பறக்கிறது","இன்று என்ன சமைக்கலாம்","காந்தி யார்","ஒரு ஊக்கமூட்டும் வரி சொல்லு","தூக்கம் வரலை என்ன பண்ணலாம்","உடல் எடை குறைக்க வழி சொல்லு","இந்தியாவின் தலைநகரம் எது","ஒரு கதை சொல்லு","{c} பற்றி சொல்லு","கவனம் அதிகரிக்க என்ன வழி"]
T["hi"]["chat"]+=["हम सपने क्यों देखते हैं","सबसे बड़ा ग्रह कौन सा है","हवाई जहाज कैसे उड़ता है","आज क्या पकाऊँ","गांधी जी कौन थे","मुझे प्रेरित करो","नींद नहीं आ रही क्या करूँ","वजन कम करने के उपाय बताओ","भारत की राजधानी क्या है","एक कहानी सुनाओ","{c} के बारे में बताओ","ध्यान बढ़ाने का तरीका बताओ"]
T["rom"]["chat"]+=["oru kadhai sollu","enna cook pannalam","unga peru enna","ek kahani sunao","aaj kya banau","neend nahi aa rahi","motivate me da","tell me a fact"]
T["en"]["code"]+=["my program throws a null pointer exception","write a class for a bank account","what does this function return","help me with a bug in my loop","make a REST API in {l}","how do I use async await","create a SQL table for students","regex to validate an email","why is my code not compiling","convert this code to {l}"]
T["ta"]["code"]+=["என் program ல error வருது","{l} ல function எழுதிக் கொடு","இந்த bug ஐ சரி பண்ணு","{l} loop எப்படி எழுதுறது","API உருவாக்கும் கோடு காட்டு","{k} பண்ண ஒரு script வேணும்","SQL query எழுதிக் கொடு","கோட் compile ஆகலை ஏன்","இந்த கோடை {l} க்கு மாற்று"]
T["hi"]["code"]+=["मेरे program में error आ रहा है","{l} में function लिखो","इस bug को ठीक करो","{l} में loop कैसे लिखते हैं","API बनाने का कोड दिखाओ","{k} के लिए script चाहिए","SQL query लिख दो","कोड compile क्यों नहीं हो रहा","इस कोड को {l} में बदलो"]
T["rom"]["code"]+=["python la function ezhuthu","bug fix pannu","{l} mein loop kaise likhte hain","sql query likh do","code compile aagala","{l} code kudu"]
T["ta"]["route"]+=["{c} ல இருந்து {d} எத்தனை கிமீ","{c} to {d} எவ்ளோ தூரம்","{c} இருந்து {d} பஸ் பயணம் எவ்வளவு நேரம்"]
T["hi"]["route"]+=["{c} से {d} के बीच कितनी दूरी है","{c} से {d} कितने किमी है","{c} से {d} ट्रेन का सफर कितना लंबा है"]
T["ta"]["time"]+=["டைம் என்ன ஆகுது","இப்போ நேரம் சொல்லுங்க"]; T["hi"]["time"]+=["टाइम क्या हुआ है","अभी का समय बताइए"]
T["ta"]["weather"]+=["இன்னைக்கு குளிர் அதிகமா இருக்குமா","வெளியே மழை பெய்யுதா"]; T["hi"]["weather"]+=["आज ठंड ज्यादा होगी क्या","बाहर बारिश हो रही है क्या"]
random.seed(11); train=[]
for lg in T:
    for lab in LABELS:
        seen=set()
        for _ in range(900):
            s=noise(fill(random.choice(T[lg][lab]),lg))
            seen.add(s)
            if len(seen)>=90: break
        train+=[{"text":s,"label":lab,"lang":lg} for s in seen]
random.shuffle(train)
test2=[{"text":t,"label":l,"lang":lg} for lg,v in {
"en":[("why do cats purr","chat"),("could you check the clock for me","time"),("any chance of thunderstorms in Kochi this evening","weather"),("what's the driving distance from Pune to Nagpur","route"),("design a minimalist logo of a mountain","image"),("put together a pitch deck about electric vehicles","presentation"),("write a recursive fibonacci function","code")],
"ta":[("பூமி ஏன் உருண்டையா இருக்கு","chat"),("கடிகாரத்துல இப்போ என்ன காட்டுது","time"),("கோயம்புத்தூர்ல இன்னைக்கு மழை வருமா","weather"),("திருச்சியில இருந்து ராமேஸ்வரம் எவ்வளவு கிலோமீட்டர் இருக்கும்","route"),("நிலா வெளிச்சத்துல ஒரு கோயில் படம் உருவாக்கு","image"),("மின்சார வாகனங்கள் பத்தி ஸ்லைடு செஞ்சு கொடு","presentation"),("பைத்தான்ல ஃபிபனாச்சி செயல்பாடு எழுதிக் கொடு","code")],
"hi":[("बिल्लियाँ घुरघुराती क्यों हैं","chat"),("ज़रा घड़ी देखकर बताओ कितना बजा","time"),("कोच्चि में आज शाम आँधी आने की संभावना है क्या","weather"),("पुणे से नागपुर सड़क से कितनी दूरी है","route"),("पहाड़ का एक सादा लोगो डिज़ाइन करो","image"),("इलेक्ट्रिक वाहनों पर एक पिच डेक बना दो","presentation"),("रिकर्सिव फिबोनैचि फंक्शन लिख दो","code")],
"rom":[("bhai tu kya kar raha hai","chat"),("clock la ippo evlo","time"),("kochi mein aaj shaam ko toofan aayega kya","weather"),("pune to nagpur kitna door hai","route"),("oru malai padam create pannu","image"),("electric vehicles pathi slides kudu","presentation"),("fibonacci function likh do python mein","code")]}.items() for t,l in v]
seen_tr={x["text"].lower() for x in train}
assert not any(x["text"].lower() in seen_tr for x in test+test2)
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
def norm(s): return s.lower().strip()
vec=TfidfVectorizer(analyzer="char_wb",ngram_range=(2,5),sublinear_tf=True,min_df=2,max_features=40000)
A=vec.fit_transform([norm(x["text"]) for x in train]); ytr=[x["label"] for x in train]
clf=LogisticRegression(C=20,max_iter=3000).fit(A,ytr)
def ev(name,data):
    p=clf.predict(vec.transform([norm(x["text"]) for x in data])); y=[x["label"] for x in data]
    out={"n":len(data),"overall":round(float(np.mean([a==b for a,b in zip(p,y)])),3)}
    for lg in ["en","ta","hi","rom"]: out[lg]=round(float(np.mean([p[i]==y[i] for i,x in enumerate(data) if x["lang"]==lg])),3)
    print(name,out); print("  wrong:",[(data[i]["text"],y[i],str(p[i])) for i in range(len(y)) if p[i]!=y[i]]); return out
r1=ev("dev set (v1 test, used while tuning)",test); r2=ev("fresh test2 (never used for tuning)",test2)
json.dump({"train_n":len(train),"dev":r1,"fresh":r2},open("./metrics.json","w"),ensure_ascii=False)
# ---- export for Node: no Python needed on the server ----
vocab=vec.vocabulary_; idf=vec.idf_
terms=[None]*len(vocab)
for t,i in vocab.items(): terms[i]=t
model={"labels":list(clf.classes_),"ngram":[2,5],"analyzer":"char_wb","terms":terms,"idf":[round(float(x),5) for x in idf],"coef":[[round(float(v),4) for v in row] for row in clf.coef_],"intercept":[round(float(v),4) for v in clf.intercept_]}
json.dump(model,open("./model.json","w"),ensure_ascii=False,separators=(",",":"))
json.dump(train,open("./train.json","w"),ensure_ascii=False)
import joblib; joblib.dump({"vec":vec,"clf":clf},"./model.joblib")
