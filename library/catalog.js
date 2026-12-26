// Source URLs are official performance pages, not direct media URLs.
// Local studies are original excerpts. Each points to four bars in a one-region arrangement.
globalThis.XY_CATALOG = [
  [0,'梁山伯与祝英台','江浙 · 越剧素材','小提琴协奏曲','何占豪、陈钢作曲，谢楠独奏，景焕指挥广州交响乐团','听小提琴唱完一句后，乐队怎样接话。','2022/05/03/VIDEwfbYTvTncbVn81ZFUCOo220503','水岸问答',12],
  [0,'茉莉花','江苏','民歌改编','浙江省民族管弦乐学会、浙江交响乐团演奏','试着哼出第一句，留意下一句在哪个音上拐弯。','2025/12/14/VIDEmRtI3djdLf8NX1B8Y8NG251214','春枝',4],
  [1,'彩云追月','岭南 · 粤乐传播','民族管弦乐','央视本场署名任光、聂耳，刘沙指挥中央民族乐团','先用手匀速打拍子，再找伴奏中错开拍点的声音。曲目按粤乐传播归类，作品最初在上海发表。','2023/01/29/VIDEgaJadOHcZR1oKNN94Sa0230129','月下轻舟',0],
  [1,'步步高','广东','广东音乐','吕文成作曲，彭家鹏指挥中国广播民族乐团','留意重复短句怎样一层层向上推。','2026/09/27/VIDEYil2BdZ78RwIi0wXynrb260927','榕荫集市',20],
  [2,'春节序曲','陕西 · 陕北秧歌','管弦乐','李焕之作曲，余隆指挥中国爱乐乐团','听开头的重音和舒展的中段，比较两种节日气氛。','2024/01/03/VIDEbu664hRnNb9KATQiLep9240103','社火',24],
  [2,'新疆之春','新疆','小提琴与乐队','马耀先、李中汉作曲，邹野改编，余隆指挥中国爱乐乐团协奏','听短促的琴弓怎样把舞蹈步点带进旋律。','2022/04/27/VIDEp9mgp46e1BQ6RPVCNVal220427','风过山口',8],
  [3,'小河淌水','云南 · 弥渡','民歌改编','鲍元恺改编，黄屹指挥中国爱乐乐团','唱到长音时先别换气，听另一件乐器从哪里进入。','2025/06/18/VIDEtXP8zluqn7kghTc8Zgeq250618','山间回声',0],
  [3,'太阳出来喜洋洋','川渝','管弦乐组曲选段','选自鲍元恺《炎黄风情》，俞极指挥中国爱乐乐团','找一处像是山间呼喊的短句，试着与同伴一呼一应。','2024/02/11/VIDEgE0oHiVzdUtbltlvmuA7240211','上山路',16],
  [4,'走西口','山西 · 晋北','管弦乐组曲选段','鲍元恺改编，夏小汤指挥中国爱乐乐团','留意不同音区接过旋律时，离别的情绪怎样变化。','2025/11/25/VIDEawMJNTgV8fvpLxhDAgH2251125','长亭',12],
  [4,'对花','河北 · 沧州','管弦乐组曲选段','选自鲍元恺《炎黄风情》，俞极指挥中国爱乐乐团','把重复的短音当作问句，试着拍出乐队给的答句。','2023/10/01/VIDEPvvddoIvPdOTNYGHOkjG231001','赶集调',20]
].map(([r,title,place,genre,credit,hint,url,study,bar],i)=>({r,title,place,genre,credit,hint,
  url:'https://tv.cctv.com/'+url+'.shtml',study,bar,id:String(i+1).padStart(2,'0')}));
globalThis.XY_FOLK={title:'沂蒙山小调',place:'山东 · 临沂费县',credit:'徐晶晶演唱',
  url:'https://tv.cctv.com/2019/02/08/VIDEZwcZm5vibBaOSgPLUoLm190208.shtml'};
