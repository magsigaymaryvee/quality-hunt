// Pixel villagers, copied from the Quality Hunt website (lib/village-world.ts): same drawings, same colours.
const OUT="#2B1D18";
const HEX={};const rgb=h=>HEX[h]||(HEX[h]=(n=>[n>>16&255,n>>8&255,n&255])(parseInt(h.slice(1),16)));
class Grid{
  constructor(w,h){this.w=w;this.h=h;this.d=new Array(w*h).fill(null);}
  set(x,y,c){x=Math.floor(x);y=Math.floor(y);if(!c||x<0||y<0||x>=this.w||y>=this.h)return;this.d[y*this.w+x]=c;}
  get(x,y){x=Math.floor(x);y=Math.floor(y);if(x<0||y<0||x>=this.w||y>=this.h)return null;return this.d[y*this.w+x];}
  rect(x,y,w,h,c){for(let j=0;j<h;j++)for(let i=0;i<w;i++){const X=x+i,Y=y+j;this.set(X,Y,typeof c==='function'?c(X,Y,i,j):c);}}
  ell(cx,cy,rx,ry,c,cond){for(let y=Math.floor(cy-ry-1);y<=Math.ceil(cy+ry+1);y++)for(let x=Math.floor(cx-rx-1);x<=Math.ceil(cx+rx+1);x++){const dx=(x+.5-cx)/rx,dy=(y+.5-cy)/ry;if(dx*dx+dy*dy<=1&&(!cond||cond(x,y)))this.set(x,y,typeof c==='function'?c(x,y,dx,dy):c);}}
  outline(c){const a=[];for(let y=0;y<this.h;y++)for(let x=0;x<this.w;x++){if(this.get(x,y))continue;if(this.get(x-1,y)||this.get(x+1,y)||this.get(x,y-1)||this.get(x,y+1))a.push([x,y]);}a.forEach(([x,y])=>this.set(x,y,c));}
  toCanvas(){const cv=document.createElement('canvas');cv.width=this.w;cv.height=this.h;const c=cv.getContext('2d');const im=c.createImageData(this.w,this.h);this.d.forEach((h,i)=>{if(!h)return;const[r,g,b]=rgb(h);im.data.set([r,g,b,255],i*4);});c.putImageData(im,0,0);return cv;}
}
const sh=(b,d,l)=>(x,y,dx,dy)=>dx>0.45?d:(dx<-0.3&&dy<-0.2?l:b);

// ---------- palette bits ----------
const MUS=['#F0CF7A','#C9A24E','#FBE3A6'],EUC=['#2F6B62','#245249','#3F857A'],BRK=['#9E4931','#7A3524','#BE5D42'];
const SK={light:['#F6D2B0','#DDAA84','#FFE4CC'],fair:['#F3C9A0','#D9A07A','#FBDDBF'],tan:['#D9A070','#B8804F','#EDBA8C'],brown:['#C98B62','#A86E4A','#E0A57C'],deep:['#8A5A3C','#6E4428','#A8714E']};
const HR={brown:['#5A3424','#3E2218','#7E4C34'],ginger:['#D9773A','#B35A26','#F09A55'],black:['#3A2A22','#24180F','#5A4234'],blonde:['#E8C66A','#C9A24E','#F7E09A'],grey:['#B8B2A8','#8E887E','#DAD5CC'],auburn:['#8A3A2A','#6A2618','#B0553E'],pink:['#D9536A','#B03A50','#F07A8C'],chestnut:['#7A4A2A','#5A3218','#9E6A44']};
const PANTS={dark:['#3B3A44','#2A2932'],blue:['#4E6A86','#3C546C'],brown:['#6B4A2E','#4E341E'],green:['#4E6A3A','#3A5028']};



const CH={
  mayor:{name:"Mayor Hunt",role:"The owner · reads and approves everything",skin:SK.fair,hair:HR.brown,eye:'#3F857A',cloth:BRK,pants:PANTS.dark,style:'long',neck:MUS,prop:'clipboard',
    zone:[30,96,132,146],lines:["Good morning, village! Remember the rule: show me first, then we go.","Every pin, post and listing gets my stamp before it goes out.","I'm the real person here. The villagers help. I decide."]},
  wren:{name:"Wren",role:"Lookout · Trend Spotter",skin:SK.light,hair:HR.blonde,eye:'#3F7FB0',cloth:['#6B8A3A','#4E6A28','#8AA85A'],pants:PANTS.brown,style:'messy',neck:['#8A5A34','#6E4626','#A8744A'],prop:'spyglass',
    zone:[104,176,31,34],lane:152,lines:["From up here I can see what people are searching for.","I spot the trend. The others turn it into something useful.","Seasons change fast. I keep my spyglass handy."]},
  juno:{name:"Juno",role:"Café listener · Audience Researcher",skin:SK.tan,hair:HR.black,eye:'#5A3A2A',cloth:['#E8DCC4','#C9BCA2','#F7EEDC'],pants:PANTS.brown,style:'bun',apron:'#7FA88F',prop:'notebook',
    zone:[24,92,240,256],lane:104,lines:["When lots of people ask the same question, I write it down.","I never keep names. Just the problems, in their own words.","Good ideas start with listening."]},
  maple:{name:"Maple",role:"Shopkeeper · Listing Writer",skin:SK.fair,hair:HR.auburn,eye:'#4E8A3A',cloth:['#E0B95A','#B8923F','#F5D98A'],pants:PANTS.dark,style:'bob',apron:'#9E4931',prop:'bag',
    zone:[274,326,132,146],lines:["New sign in the window. Every word helps buyers find us.","I only change a listing after the Mayor says yes.","Clear words beat fancy words."]},
  clove:{name:"Clove",role:"Market stall · Copywriter",skin:SK.deep,hair:HR.black,eye:'#3A2A22',cloth:['#3A7CA5','#2C6184','#5A9AC2'],pants:PANTS.dark,style:'short',beard:true,neck:MUS,prop:'chalk',
    zone:[160,204,278,290],lane:146,lines:["Fresh chalkboard, clearer promise.","Before and after, side by side. The Mayor picks.","Say what it does. Then stop."]},
  pip:{name:"Pip",role:"Painter · Pin Designer",skin:SK.light,hair:HR.ginger,eye:'#4E8A3A',cloth:['#F3EEE7','#D2C7B6','#FFFFFF'],pants:PANTS.blue,style:'messy',hat:'beret',hatCol:EUC,kerchief:true,prop:'brush',
    zone:[222,258,132,146],lines:["Hung three new pins in the gallery today!","Every painting needs one clear idea.","Holiday pins go up first. Their season ends soonest."]},
  quill:{name:"Quill",role:"Town crier · Caption Writer",skin:SK.brown,hair:HR.auburn,eye:'#5A3A2A',cloth:['#6A4C93','#523A75','#8A6CB3'],pants:PANTS.dark,style:'messy',neck:['#F3EEE7','#D2C7B6','#FFFFFF'],prop:'feather',
    zone:[120,136,204,228],lines:["Hear ye! One story, told a few different ways.","My captions are drafts. The Mayor posts them.","Short sentences. No hype. That's the Quality Hunt way."]},
  indie:{name:"Indie",role:"Stage director · Video Script Writer",skin:SK.fair,hair:HR.black,eye:'#3A2A22',cloth:['#2E2E36','#1E1E26','#46464F'],pants:PANTS.dark,style:'bob',glasses:'#1E1E26',shades:true,neck:['#C0392B','#962D22','#E0584A'],prop:'clapper',
    zone:[256,296,198,202],lane:238,lines:["Hook in two seconds or we lose them!","Only music we're allowed to use. Always.","Short scripts. Every word earns its spot."]},
  ivy:{name:"Ivy",role:"Print-shop artisan · Graphic Designer",skin:SK.tan,hair:HR.chestnut,eye:'#4E8A3A',cloth:['#4E8A5A','#3A6A44','#6EAA78'],pants:PANTS.blue,style:'long',hat:'bandana',hatCol:MUS,apron:'#C9A24E',prop:'ruler',
    zone:[256,310,284,294],lane:238,lines:["Fonts loaded. Now we draw.","Same colours, same feel, every time.","Seasonal things get their own season colours."]},
  otis:{name:"Otis",role:"Mail carrier · Reply Drafter",skin:SK.brown,hair:HR.black,eye:'#4A3326',cloth:EUC,pants:PANTS.dark,style:'short',hat:'cap',hatCol:MUS,strap:true,prop:'mailbag',
    zone:[160,206,132,146],lines:["I draft kind replies. The Mayor reads them before they're sent.","Grumpy letters? I leave those for the Mayor.","Every letter deserves a real answer."]},
  bram:{name:"Bram",role:"Bookkeeper · Weekly Analyst",skin:SK.fair,hair:HR.grey,eye:'#5A7A9A',cloth:['#6B4A2E','#4E341E','#8A6444'],pants:PANTS.brown,style:'short',glasses:'#3A2A22',beard:true,prop:'ledger',
    zone:[108,144,132,146],lines:["I don't guess numbers. I count them.","Every week I close the books.","What worked? Do more of it. What didn't? Try something new."]},
  marge:{name:"Marge",role:"Town board keeper · Weekly Planner",skin:SK.light,hair:HR.grey,eye:'#6A5A8A',cloth:['#9A7FB8','#7A6098','#B89FD4'],pants:PANTS.dark,style:'bun',glasses:'#6A4C93',prop:'scroll',
    zone:[186,226,184,190],lines:["A short list beats a long one.","Approvals first, then everything else.","Unfinished jobs carry over. Old ones get crossed off."]},
  sunny:{name:"Sunny",role:"Festival organizer · Launch Planner",skin:SK.tan,hair:HR.pink,eye:'#5A3A2A',cloth:['#F2994A','#C9702E','#FBC48A'],pants:PANTS.blue,style:'long',neck:['#F27BA6','#C9557E','#F7A6C4'],prop:'ribbon',
    zone:[140,214,218,232],lines:["Every launch is a festival!","I bring the Mayor a few ideas. The Mayor picks one.","Tease, launch, then keep the party going."]},
  fern:{name:"Fern",role:"Gardener · Seasonal Planner",skin:SK.brown,hair:HR.chestnut,eye:'#4E6A3A',cloth:['#5E8A3A','#46702A','#7EAA5A'],pants:PANTS.brown,style:'long',hat:'straw',prop:'seeds',
    zone:[404,456,126,144],lines:["I plant next season's ideas before it arrives.","Every season gets its own colours.","Some months the field rests. So does the Mayor."]},
  rook:{name:"Rook",role:"Dock traveler · Forum Scout",skin:SK.fair,hair:HR.grey,eye:'#5A7A9A',cloth:['#2F4A5A','#22384A','#466A7E'],pants:PANTS.dark,style:'short',hat:'hood',hatCol:['#2F4A5A','#22384A','#466A7E'],beard:true,prop:'bottle',
    zone:[340,352,255,257],lane:322,lines:["I read what people are asking out there.","I draft a helpful reply. The Mayor decides if it goes.","Helpful first. Never pushy."]},
  hazel:{name:"Hazel",role:"Inspector · Content Reviewer",skin:SK.deep,hair:HR.black,eye:'#3A2A22',cloth:['#C9A24E','#9E7A2E','#E8C66A'],pants:PANTS.dark,style:'bun',glasses:'#3A2A22',neck:EUC,prop:'magnifier',
    zone:[326,352,216,226],lane:322,lines:["Nothing goes public before I check it.","Not good enough? It goes back for fixes.","Honest words only. That's my list."]},
  sage:{name:"Sage",role:"Web hut keeper · Website Checker",skin:SK.brown,hair:HR.chestnut,eye:'#3F857A',cloth:['#2F6B62','#22524B','#4A8A80'],pants:PANTS.blue,style:'bob',glasses:'#2E2E36',neck:MUS,prop:'laptop',
    zone:[60,96,293,296],lane:104,lines:["Every morning I walk the whole website and check the links.","A post is ready? It goes on the Mayor's desk first.","Broken link? Not on my watch."]},
};


function portrait(c){
  const g=new Grid(48,48),[cb,cd,cl]=c.cloth,[sb,sd,sl]=c.skin,[hb,hd,hl]=c.hair;
  if(c.hat==='hood'){g.ell(24,21,17.5,19,OUT);g.ell(24,21,16.5,18,sh(...c.hatCol));}
  else if(c.style==='long'){g.ell(24,22,16.5,17.5,sh(hb,hd,hl));g.rect(7,22,34,20,(x)=>x>31?hd:(x<11?hl:hb));for(let x=7;x<41;x+=3)g.set(x,41+(x%2),hb);}
  if(c.style==='bun'&&c.hat!=='hood'){g.ell(24,5,6.5,5,OUT);g.ell(24,5,5.5,4,sh(hb,hd,hl));}
  g.ell(24,51,21,14,sh(cb,cd,cl));
  if(c.hat==='hood')g.ell(24,51,21,14,sh(...c.hatCol),(x,y)=>x<15||x>32);
  g.rect(19,29,10,10,(x,y)=>y<33||x>25?sd:sb);
  g.ell(12.5,24,2.7,3.7,OUT);g.ell(12.9,24,1.8,2.8,sb);g.ell(35.5,24,2.7,3.7,OUT);g.ell(35.1,24,1.8,2.8,sd);
  g.ell(24,22,12,14,OUT);g.ell(24,22,11,13,sh(sb,sd,sl));
  if(c.beard){g.ell(24,29,11,7.5,sh(hb,hd,hl),(x,y)=>y>=26);g.rect(20,26,8,2,hb);}
  g.ell(24,15,13.2,10.5,sh(hb,hd,hl),(x,y)=>y<=16);
  for(let x=12;x<=36;x++){
    let L=c.style==='long'?17+Math.round(1.6*Math.sin(x*.8))+(x<19?3:0):c.style==='messy'?16+[0,2,1,3][x%4]:c.style==='bob'?17+(x%3===0?1:0):16+(x%2);
    for(let y=14;y<=L;y++)g.set(x,y,y===L?hd:hb);
    if([sb,sd,sl].includes(g.get(x,L+1)))g.set(x,L+1,hd);
  }
  if(c.style==='long'){g.rect(11,16,4,21,(x)=>x===14?hd:hb);g.rect(33,16,4,21,(x)=>x===33?OUT:hd);}
  if(c.style==='bob'){g.rect(10,15,5,17,(x)=>x===14?hd:hb);g.rect(33,15,5,17,(x)=>x===33?OUT:hd);g.rect(10,31,5,1,hd);g.rect(33,31,5,1,hd);}
  if(c.style==='messy'){g.ell(15,9,4.5,3.2,hb);g.ell(31,8,4.5,3.5,hd);g.ell(23,5,4,3,hl);g.ell(12,14,3,4,hb);g.ell(36,14,3,4,hd);}
  if(c.style==='short'||c.style==='bun'){g.rect(12,15,3,8,hb);g.rect(33,15,3,8,hd);}
  for(let i=0;i<6;i++)g.set(17+i,7+(i>>1),hl);
  g.rect(17,21,4,1,OUT);g.rect(17,22,1,2,'#FFFFFF');g.rect(18,22,2,2,c.eye);g.set(19,23,OUT);g.set(18,22,'#FFFFFF');
  g.rect(27,21,4,1,OUT);g.rect(30,22,1,2,'#FFFFFF');g.rect(28,22,2,2,c.eye);g.set(28,23,OUT);g.set(29,22,'#FFFFFF');
  g.rect(17,19,4,1,hd);g.rect(27,19,4,1,hd);
  g.set(24,25,sd);g.set(24,26,sd);g.set(23,27,sd);
  [[21,29],[22,30],[23,30],[24,30],[25,30],[26,29]].forEach(([x,y])=>g.set(x,y,'#8A3A30'));g.rect(23,31,2,1,'#C8665A');
  if(!c.beard){g.rect(16,26,3,1,'#F09A8A');g.rect(29,26,3,1,'#F09A8A');}
  if(c.glasses){const k=c.glasses;[[16,20],[26,20]].forEach(([x,y])=>{g.rect(x,y,6,1,k);g.rect(x,y+5,6,1,k);g.rect(x,y,1,6,k);g.rect(x+5,y,1,6,k);if(c.shades){g.rect(x+1,y+1,4,4,'#2E2E36');g.set(x+1,y+1,'#8A8A9A');}});g.rect(22,22,4,1,k);}
  if(c.hat==='beret'){g.ell(22,8,15.5,5.6,OUT);g.ell(22,8,14.5,4.6,sh(...c.hatCol));g.rect(21,1,2,3,c.hatCol[1]);}
  if(c.hat==='cap'){g.ell(24,13,14,9.5,OUT,(x,y)=>y<=13);g.ell(24,13,13,8.5,sh(...c.hatCol),(x,y)=>y<=13);g.rect(10,13,28,3,c.hatCol[1]);g.ell(24,17,16,2.8,OUT);g.ell(24,17,15,1.9,c.hatCol[1]);g.rect(22,7,4,3,EUC[0]);g.set(23,8,'#FFFFFF');}
  if(c.hat==='straw'){const S=sh('#E8C66A','#C9A24E','#F7E09A');g.ell(24,8,10,7,OUT,(x,y)=>y<=12);g.ell(24,8,9,6,S,(x,y)=>y<=12);g.ell(24,13,20,4.2,OUT);g.ell(24,13,19,3.3,S);g.rect(15,10,18,2,BRK[0]);}
  if(c.hat==='bandana'){g.rect(10,7,28,6,OUT);g.rect(11,8,26,4,(x,y)=>x>30?c.hatCol[1]:(y===8?c.hatCol[2]:c.hatCol[0]));g.ell(39,12,2.5,2.5,c.hatCol[1]);for(let x=13;x<35;x+=5)g.set(x,10,'#FFFFFF');}
  if(c.hat==='hood'){g.ell(24,9,15,8,sh(...c.hatCol),(x,y)=>y<=12);g.rect(9,12,4,20,c.hatCol[0]);g.rect(35,12,4,20,c.hatCol[1]);}
  if(c.neck){g.ell(24,38,11.5,4,OUT);g.ell(24,38,10.5,3,sh(...c.neck));g.rect(27,40,4,7,(x)=>x===30?c.neck[1]:c.neck[0]);}
  if(c.apron){g.rect(16,40,16,8,c.apron);g.rect(17,36,2,4,c.apron);g.rect(29,36,2,4,c.apron);}
  if(c.kerchief){for(let r=0;r<7;r++)g.rect(18+r,37+r,12-2*r,1,r===6?MUS[1]:MUS[0]);g.set(12,44,BRK[0]);g.set(35,42,EUC[0]);g.set(31,46,MUS[1]);}
  if(c.strap){g.rect(17,37,14,2,MUS[0]);for(let i=0;i<14;i++)g.rect(12+i,37+Math.floor(i*.8),2,2,'#7A4E2A');}
  g.outline(OUT);
  return g.toCanvas();
}

function villagerPic(id){const c=CH[id];if(!c.url)c.url=portrait(c).toDataURL();return c.url;}