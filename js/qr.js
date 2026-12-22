/* 주소를 QR 코드로 바꿔요 (바이트 모드, 오류 정정 M, 1~6 버전 = 106글자까지) */
"use strict";
G2.qr=(text,forceMask)=>{
  const data=[...new TextEncoder().encode(text)];
  const SPEC=[null,[16,10,1],[28,16,1],[44,26,1],[32,18,2],[43,24,2],[27,16,4]]; // [블록당 자료, 블록당 오류 정정, 블록 수]
  const ver=[1,2,3,4,5,6].find(v=>data.length+2<=SPEC[v][0]*SPEC[v][2]);
  if(!ver)return null;
  const [dn,en,bn]=SPEC[ver],size=17+ver*4;

  const EXP=[],LOG=[];for(let i=0,x=1;i<255;i++){EXP[i]=x;LOG[x]=i;x<<=1;if(x&256)x^=285}
  const mul=(a,b)=>a&&b?EXP[(LOG[a]+LOG[b])%255]:0;
  let gen=[1];for(let i=0;i<en;i++){const g=[...gen,0];gen.forEach((c,j)=>g[j+1]^=mul(c,EXP[i]));gen=g}
  const ecc=block=>{const r=[...block,...Array(en).fill(0)];for(let i=0;i<block.length;i++){const c=r[i];if(c)gen.forEach((g,j)=>r[i+j]^=mul(g,c))}return r.slice(block.length)};

  const bits=[];const put=(v,n)=>{for(let i=n-1;i>=0;i--)bits.push(v>>i&1)};
  put(4,4);put(data.length,8);data.forEach(b=>put(b,8));
  const cap=dn*bn*8;put(0,Math.min(4,cap-bits.length));while(bits.length%8)bits.push(0);
  const words=[];for(let i=0;i<bits.length;i+=8)words.push(parseInt(bits.slice(i,i+8).join(''),2));
  for(let p=236;words.length<dn*bn;p^=236^17)words.push(p);
  const blocks=Array.from({length:bn},(_,b)=>words.slice(b*dn,b*dn+dn)),eccs=blocks.map(ecc),out=[];
  for(let i=0;i<dn;i++)blocks.forEach(b=>out.push(b[i]));
  for(let i=0;i<en;i++)eccs.forEach(b=>out.push(b[i]));

  const M=Array.from({length:size},()=>Array(size).fill(null)),fixed=M.map(r=>r.map(()=>false));
  const set=(r,c,v)=>{if(r>=0&&c>=0&&r<size&&c<size){M[r][c]=v;fixed[r][c]=true}};
  const square=(r,c,rad)=>{for(let y=-rad;y<=rad;y++)for(let x=-rad;x<=rad;x++){const d=Math.max(Math.abs(x),Math.abs(y));set(r+y,c+x,d!==rad-(rad===4?0:1)&&!(rad===4&&d===2)&&d<=(rad===4?3:2))}};
  [[3,3],[3,size-4],[size-4,3]].forEach(([r,c])=>square(r,c,4));
  if(ver>1)square(size-7,size-7,2);
  for(let i=8;i<size-8;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
  const format=mask=>{
    let d=mask,r=d;for(let i=0;i<10;i++)r=r<<1^(r>>9)*0x537; // 오류 정정 M의 표시 값은 00
    const f=(d<<10|r)^0x5412,bit=i=>(f>>i&1)===1;
    for(let i=0;i<=5;i++)set(i,8,bit(i));set(7,8,bit(6));set(8,8,bit(7));set(8,7,bit(8));for(let i=9;i<15;i++)set(8,14-i,bit(i));
    for(let i=0;i<8;i++)set(8,size-1-i,bit(i));for(let i=8;i<15;i++)set(size-15+i,8,bit(i));
    set(size-8,8,true);
  };
  format(0);
  let k=0;
  for(let right=size-1;right>=1;right-=2){
    if(right===6)right=5;
    for(let v=0;v<size;v++)for(let j=0;j<2;j++){
      const c=right-j,up=(right+1&2)===0,r=up?size-1-v:v;
      if(!fixed[r][c]){M[r][c]=k<out.length*8?(out[k>>3]>>(7-(k&7))&1)===1:false;k++}
    }
  }
  const F=[(r,c)=>(r+c)%2,r=>r%2,(r,c)=>c%3,(r,c)=>(r+c)%3,(r,c)=>((r>>1)+(c/3|0))%2,(r,c)=>r*c%2+r*c%3,(r,c)=>(r*c%2+r*c%3)%2,(r,c)=>((r+c)%2+r*c%3)%2];
  const flip=m=>{for(let r=0;r<size;r++)for(let c=0;c<size;c++)if(!fixed[r][c]&&F[m](r,c)===0)M[r][c]=!M[r][c]};
  const penalty=()=>{
    let p=0,dark=0;
    for(let a=0;a<size;a++)for(const get of [i=>M[a][i],i=>M[i][a]]){let n=1;for(let i=1;i<=size;i++){if(i<size&&get(i)===get(i-1))n++;else{if(n>=5)p+=n-2;n=1}}}
    for(let r=0;r<size;r++)for(let c=0;c<size;c++){if(M[r][c])dark++;if(r&&c&&M[r][c]===M[r-1][c]&&M[r][c]===M[r][c-1]&&M[r][c]===M[r-1][c-1])p+=3}
    return p+Math.floor(Math.abs(dark*20/size/size-10))*10;
  };
  let best=forceMask??0;
  if(forceMask==null){let low=Infinity;for(let m=0;m<8;m++){flip(m);format(m);const p=penalty();if(p<low){low=p;best=m}flip(m)}}
  flip(best);format(best);
  return M;
};
G2.qrSvg=text=>{
  const m=G2.qr(text);if(!m)return '';
  const n=m.length+8;
  return `<svg class="qr" viewBox="0 0 ${n} ${n}" role="img" aria-label="학생 접속 QR 코드" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="#fff"/><path fill="#000" d="${m.flatMap((row,r)=>row.map((v,c)=>v?`M${c+4} ${r+4}h1v1h-1z`:'')).join('')}"/></svg>`;
};
