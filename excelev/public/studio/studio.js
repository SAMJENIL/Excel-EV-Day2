(() => {
// Excel EV Studio. Model space in centimetres, Y up, front towards -X.
function excelScooter(prime, extras, lamps) {
    const {sin,cos,PI,abs,pow,sign}=Math, tau=PI*2;
    const model=[], has=id=>extras.includes("EV-"+id);
    const paint="paint", graphite="#292e35", rim="#31343c", alloy="#adb4bd", rubber="#242529",
        dark="#11151a", black="#20242a", chrome="#d0d6dd", leather=has("SEAT")?"#874e32":"#39383d",
        led=lamps?"light":"#8398a5", red="#cf1725";
    const unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)};
    const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
    const sub=(a,b)=>a.map((v,i)=>v-b[i]);
    function mesh(mat,m,n,point,wrap=false) {
        const p=[],normal=[],idx=[];
        for(let i=0;i<=m;i++) for(let j=0;j<n;j++) p.push(point(i/m,j*tau/n));
        for(let i=0;i<=m;i++) for(let j=0;j<n;j++){
            const k=i*n+j, b=i*n+(j+1)%n, a=i*n+(j+n-1)%n;
            const u= i===m ? (wrap?n+j:k):k+n, v=i===0?(wrap?(m-1)*n+j:k):k-n;
            normal.push(unit(cross(sub(p[u],p[v]),sub(p[b],p[a]))));
            if(i<m) idx.push(k,k+n,b,b,k+n,b+n);
        }
        model.push({mat,p,normal,idx});
    }
    function curve(rows,t) {
        const x=t*(rows.length-1), i=Math.min(rows.length-2,Math.floor(x)), f=x-i;
        return rows[i].map((b,k)=>{
            const a=rows[Math.max(i-1,0)][k], c=rows[i+1][k], d=rows[Math.min(i+2,rows.length-1)][k];
            return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)));
        });
    }
    const sp=(x,e)=>sign(x)*pow(abs(x),e);
    // Each cross section specifies axis, centre, half height/depth and half width.
    function hull(mat,axis,rows,e=.62,z=0) {
        mesh(mat,(rows.length-1)*5,48,(t,a)=>{
            const [x,y,h,w]=curve(rows,t),s=sp(sin(a),e)*Math.max(.001,h),c=sp(cos(a),e)*Math.max(.001,w);
            return axis==="x"?[x,y+s,z+c]:[y+s,x,z+c];
        });
    }
    function box(mat,x,y,z,l,h,w,e=.32,tilt=0) {
        mesh(mat,16,28,(t,a)=>{
            const b=(t-.5)*PI, v=sp(cos(b),e), X=l*.5*v*sp(cos(a),e),Y=h*.5*sp(sin(b),e);
            return [x+X*cos(tilt)-Y*sin(tilt),y+X*sin(tilt)+Y*cos(tilt),z+w*.5*v*sp(sin(a),e)];
        });
    }
    function rod(mat,p,q,r,s=r,n=12) {
        const d=unit(sub(q,p)),v=unit(cross(d,abs(d[1])<.9?[0,1,0]:[1,0,0])),w=cross(d,v);
        mesh(mat,5,n,(t,a)=>{
            const j=Math.round(t*5),f=[0,0,.03,.97,1,1][j],rad=[0,.94,1,1,.94,0][j]*(r+f*(s-r));
            return p.map((k,i)=>k+(q[i]-k)*f+rad*(v[i]*cos(a)+w[i]*sin(a)));
        });
    }
    function ring(mat,x,y,z,r,s,width=s,m=60,n=12) {
        mesh(mat,m,n,(t,a)=>[x+(r+s*cos(a))*cos(t*tau),y+(r+s*cos(a))*sin(t*tau),z+width*sin(a)],true);
    }
    const R=prime?25:24, X=prime?67:65;
    for(const x of [-X,X]){
        const disk=(m,r,w,z=0)=>rod(m,[x,R,z-w/2],[x,R,z+w/2],r,r,48);
        ring(rubber,x,R,0,R-4.5,4.5,5.2,96,28);
        for(const z of [-1.75,1.75])ring(dark,x,R,z,R-.32,.14,.12,90,6);
        for(const side of [-1,1]){
            const z=side*5;
            ring("#292b30",x,R,z,R-4.2,.18,.18);
            ring(black,x,R,z*.85,R-8.4,1.15,.9);
            ring(graphite,x,R,z*.99,R-8.65,.26,.22);
            for(let k=0;k<36;k++){
                const a=tau*k/36;
                const pos=(r,b,w)=>[x+r*cos(a+b),R+r*sin(a+b),w*side];
                rod(dark,pos(R,.02,0),pos(R-1,.095,3.1),.13,.16,5);
                if(k%6===0){
                    rod(black,pos(3,0,2.1),pos(R-9,.29,3.7),1.25,.8,8);
                    rod(graphite,pos(5,.12,3.12),pos(R-9,.29,4.62),.44,.32,6);
                    rod(black,pos(8,.19,2.7),pos(R-9,.08,3.4),.86,.58,7);
                }
            }
        }
        disk(black,4.6,11);
        if(x>0){disk(graphite,11.6,8);disk(rim,9,9)}
        disk(graphite,3.8,15);
        ring(alloy,x,R,5.6,9.2,1.6,.36,64);
        for(let j=0;j<18;j++){
            const a=tau*j/18, at=(r,z)=>[x+r*cos(a),R+r*sin(a),z];
            rod(graphite,at(9.6,5.9),at(9.6,6.1),.43,.43,7);
            if(j%3===0) rod(rim,at(3,5.4),at(8.6,5.6),.94,.85);
        }
        box(black,x+9,R+3,6.3,5,8,3,.5,-.2);
        for(const k of [-1,1]) {
            rod(alloy,[x,R,k*7],[x,R,k*10],1.8,1.8,6);
            if(x<0){
                rod(graphite,[x,R-2,k*7.7],[x+6,R+19,k*7.7],2.1,1.8);
                rod(rim,[x+6,R+18,k*7.7],[x+15,64,k*7.7],1.32);
                rod(black,[x+8,51,k*7.7],[x+15,71,k*7.7],1.98);
                box("#ec8b22",x+3,R+11,k*9.5,1.4,6,.5,.7,-.32);
            } else {
                rod(graphite,[25,26,k*10],[x,R,k*8],4.5,3);
                rod(rim,[x,R,k*8],[x+7,62,k*12],1.64);
                for(let j=0;j<11;j++) {
                    const u=j/11;
                    mesh(black,14,6,(t,a)=>[x+7*(.22+.55*u)+(2.15+.46*cos(a))*cos(t*tau),
                        R+8+1.87*(j+t)+.46*sin(a),k*(9+2*u)+(2.15+.46*cos(a))*sin(t*tau)]);
                }
            }
        }
    }
    // A continuous shell runs from the steering neck through the floor to the tail.
    // Each station carries the outer keel, the inner rim and a half-width.
    const blue="#204aab",ice="#04bcd0",gun="#373940", smoked="#151b25";
    const stations=[
        [-33,98,-32,98,0],[-41,96,-28,96,12],[-46,92,-30,91,15],
        [-54,86,-34,85,18],[-61,79,-38,79,20],[-63,73,-40,73,21],
        [-64,68,-40,67,21],[-64,62,-39,62,20],[-61,57,-38,55,19],
        [-50,53,-36,47,19],[-42,43,-33,39,19],[-42,32,-30,32,19],
        [-39,22,-27,29,19],[-35,18,-23,28,19],[-27,17,-16,28,19],
        [-8,17,-4,28,19.3],[12,18,13,30,19.5],[26,19,23,34,19.75],
        [35,22,29,40,19.8],[42,31,33,45,18],[46,41,37,45,16],[47,45,47,45,0]];
    const rear=[
        [17,54,0,0],[20,53,9,11],[22,51,15,15],[25,48,20,18],[30,49,21,21],
        [41,53,20,22.2],[52,61,15,22.5],[66,64,13,21],[78,67,10,17],
        [86,68,6,12],[88,68,0,0]];
    const edge=(m,points,r)=>{
        // Sweep a rounded bead around a panel seam.
        mesh(m,Math.max(10,points.length*2),8,(t,a)=>{
            const center=curve(points,t),d=unit(sub(curve(points,min1(t+.001)),curve(points,Math.max(0,t-.001))));
            const v=unit(cross(d,abs(d[2])>.95?[0,1,0]:[0,0,1])), w=cross(v,d);
            return center.map((n,j)=>n+r*(v[j]*cos(a)+w[j]*sin(a)));
        });
    };
    const min1=v=>Math.min(1,v);
    const front=(t,a)=>{
        const [x,y,u,v,b]=curve(stations,t/21),f=(1-sp(cos(a),prime?.62:.76))*.5;
        let z=sp(sin(a),prime?.49:.64)*b;
        const crease=prime?Math.max(0,1-abs(t-5)/5)*1.3*(1-abs(z)/Math.max(b,.01))**2:0;
        return [x+(u-x)*f-crease*(1-f),y+(v-y)*f,z];
    };
    mesh(paint,78,80,(t,a)=>front(t*21,a));
    hull(black,"x",[[-42,18,0,0],[-32,18,2,16],[18,19,2,17],[32,22,1,14],[37,24,0,0]],.45);
    const mat=has("MAT");
    box(rubber,-4,28,0,49,2,36,.2);
    box(mat?"#535962":graphite,-4,29,0,45,mat?2:1,34,.19);
    for(let j=-6;j<=6;j++)box(mat?black:rubber,-4,mat?30:29.5,j*2.4,40,.38,mat?1.1:.52,.5);
    hull(black,"y",[[26,15,0,0],[30,18,11,16],[37,20,10,16],[52,19,10,17],[63,18,10,16],[69,19,0,0]]);
    for(let y of [37,46,55])box(dark,10,y,0,1,.42,25,.44);
    // Moulded wheel arches and rear drive case
    hull(paint,"x",[[-86,44,0,0],[-84,45,1,4],[-76,48,2,7],[-66,50,2.5,8.4],[-56,48,3,8.8],[-50,44,3,8],[-44,35,0,0]],.66);
    if(!prime)box(blue,-83,46.2,0,2,.86,9,.3,.27);
    hull(black,"x",[[39,38,0,0],[50,49,2,7.2],[68,52,1.7,7.5],[81,48,2.1,8],[90,37,2,8],[94,30,0,0]]);
    rod(black,[78,64,0],[89,40,0],1.7);
    box(black,91,39,0,2,15,17,.3,.35);
    box(alloy,92.3,39,0,.5,8,15,.25,.35);
    for(const k of [-1,1]){
        box(graphite,53,25,k*10.2,39,14,6,.4,-.06);
        box("#40424a",55,26,k*13,33,10.5,2,.44,-.06);
        box(black,61,26,k*14.1,17,1.2,.6,.3,-.06);
        for(const x of [43,67]) rod(alloy,[x,23,k*13.4],[x,23,k*14.4],.5,.5,6);
        const trim=[];
        for(let i=0;i<=48;i++) {
            const t=1.2+i*.344;
            const [x,y,z]=front(t,1.88);
            trim.push([x+.06,y+.07,k*(z+.19)]);
        }
        edge(prime?black:blue,trim,prime?.75:.54);
        if(prime) {
            const stripe=(m,A,B,C,D)=>{
                mesh(m,7,10,(t,a)=>{
                    const f=(sp(cos(a),.21)+1)/2;
                    return [0,1,2].map(j=>(A[j]*(1-t)+B[j]*t)*f+(C[j]*(1-t)+D[j]*t)*(1-f)+(j===2?.23*sin(a):0));
                });
            };
            const shape=(m,a,b,c,d)=>stripe(m,...[a,b,c,d].map(([x,y,z])=>[x,y,k*z]));
            shape(black,[-58,63,20],[-45,65,20.6],[-54,59,20],[-42,54,18.7]);
            shape(ice,[-55,62,20.5],[-46,63,21.6],[-54,61,20.5],[-44,61,21.6]);
            shape(ice,[-49,62,21.5],[-45,62,21.5],[-44,55,19.5],[-42,54,19.2]);
            shape(graphite,[-21,20,19.5],[27,29,20],[-30,18,17],[24,21,19]);
            shape(ice,[-11,21,19.9],[13,25,20.4],[-14,19.5,19],[9,22,20]);
        }
    }
    // Flush wrap-around lamp. Sample the same nose surface as the body.
    function lens(m,side,start,end,height,offset,raise,half) {
        mesh(m,26,16,(u,a)=>{
            const w=start+u*(end-start), y=height+raise*w*w+half*sp(sin(a),.42)*Math.min(1,(1-u)*14,start===0?1:u*14);
            const t=y>73?5-(y-73)/6:5+(73-y)/5;
            const [x,py,z]=front(t,w);
            const depth=offset+.35*sp(cos(a),.5);
            return [x-depth,py,side*(z+.3*depth)];
        });
    }
    for(const k of [-1,1]){
        if(prime){
            lens(dark,k,0,1.04,68.8,1,4,5.4);
            lens(rim,k,.1,.94,68.8,1.42,4,4.2);
            lens(smoked,k,.11,.92,68.8,1.8,4,3.72);
            lens(led,k,.1,.86,71,2,4.1,.58);
            lens("#67778c",k,.18,.67,68.45,2.2,4,2);
            lens(led,k,.28,.53,68.3,2.67,4,1.4);
            lens(led,k,.13,.74,65.95,2,4,.36);
        }else{
            lens(dark,k,0,1.06,71.7,.81,1.38,2.95);
            lens("#596372",k,0,1,71.7,1.2,1.38,2.1);
            lens(led,k,0,.93,72.25,1.6,1.38,.95);
            lens(chrome,k,0,.89,70.45,1.55,1.38,.2);
        }
    }
    if(!prime)box(led,-65.75,72.25,0,1.1,1.83,1.2,.33,-.16);
    // Handlebar pod with dark floating visor
    rod(paint,[-34,91,0],[-31,103,0],6.3);
    rod(black,[-31,102,-28],[-31,102,28],1.6);
    hull(paint,"x",[[-49,99,0,0],[-47,100,1.9,9],[-41,102,4,14],[-34,103,5.5,17],[-27,104,4.7,16],[-23,105,0,0]],prime?.42:.68);
    hull(smoked,"x",[[-49,100,0,0],[-46,102,1.5,7],[-38,106,3,11],[-31,108,3.3,12],[-25,109,0,0]],.69);
    box("#475462",-29,110,0,7,.9,16,.4,.25);
    edge(prime?graphite:led,[[-42,101,-13],[-47,100,-9],[-49,99.8,0],[-47,100,9],[-42,101,13]],.57);
    // Sculpted rear fairing, contrasting crease lines and piping
    const aft=(t,a)=>{
        const [x,y,h,w]=curve(rear,t/10),f=sp(sin(a),prime?.6:.76);
        let width=sp(cos(a),prime?.47:.61)*w;
        if(prime)width*=.9+.1*Math.max(0,1-abs(f-.06)*2);
        return [x,y+f*h,width];
    };
    mesh(paint,48,60,(t,a)=>aft(10*t,a));
    hull(leather,"x",[[5,66,0,0],[7,67,4.1,9],[12,69,7,14],[22,72,8,17],[37,73,6.6,18],[49,76,6.4,19],[61,79,5.8,18],[72,80,5.1,14],[76,80,0,0]],.64);
    for(const k of [-1,1]){
        const line=[];
        for(let i=0;i<40;i++){
            const t=3.15+i*5.85/39;
            const [x,y,z]=aft(t,-1.1+1.21/(1+Math.exp(-(t-5.1)*3)));
            line.push([x,y,k*(z+.18)]);
        }
        line.unshift([24,29,19.1*k],[28,31,19*k]);
        edge(prime?graphite:blue,line,prime?.85:.42);
        if(prime){
            const facet=(m,t0,t1,start,end,span)=>{
                mesh(m,32,12,(t,a)=>{
                    const [x,y,z]=aft(t0+(t1-t0)*t,start*(1-t)+end*t+span*sp(sin(a),.25)*sin(t*PI));
                    return [x,y,k*(z+.24+.2*cos(a))];
                });
            };
            facet(graphite,2.7,9,-.03,.44,.31);
            facet(ice,5.35,7.6,-.69,-.26,.064);
        }
        edge("#69676a",[[13,64,k*11],[17,67,k*15.8],[21,74,k*16.5],[26,79.5,k*11],[28,80,k*3]],.12);
        edge("#717176",[[44,71,k*14],[47,77,k*18.8],[51,81,k*15],[54,83,k*9],[55,83.3,0]],.12);
        edge(graphite,[[65,74,k*16],[73,76,k*17],[80,84,k*15],[80,87,k*12],[77,88,k*6],[76,88,0]],1.33);
        edge(dark,[[75,66,k*19.6],[84,68,k*15.5],[89,68,k*9],[89,68,0]],1.8);
        edge(red,[[76,66,k*19.9],[85,68,k*15.7],[90,68,k*9],[90,68,0]],1);
        const r=(m,a,b,w)=>rod(m,[a[0],a[1],k*a[2]],[b[0],b[1],k*b[2]],w);
        r(black,[-31,102,19],[-29,102,34],1.8);
        r(rim,[-29,102,33],[-29,102,35],1.93);
        r(graphite,[-32,102,17],[-32,102,23],2.75);
        r(black,[-32,102,21],[-38,100,32],.63);
        r(black,[-38,100,32],[-38,100,34],.9);
        edge(black,[[-32,104,k*17],[-33,111,k*18],[-33,116,k*23],[-31,121,k*30]],.6);
        box(black,-31,122,k*32,4.4,8.5,13,.65,.3);
        box("#91a0ae",-29,122.5,k*32,.83,6.4,11,.62,.3);
        if(k===1){
            r(graphite,[16,20,12],[22,1,21],1.1);
            r(black,[20,1,21],[25,1,21],.82);
        }
        if(has("BOX")||has("REST")){
            r(black,[73,74,13],[87,85,14],1.5);
            if(has("BOX"))r(black,[84,84,14],[109,85,14],1.5);
            if(has("REST"))r(graphite,[84,83,13],[85,98,13],1.1);
        }
    }

    if(has("REST"))box(leather,84,98,0,6,16,34,.52,-.13);
    if(has("BOX")){
        box(black,104,86,0,32,3,40,.32);
        box(graphite,104,99,0,32,26,43,.4);
        box(dark,104,103,0,33,2,44,.28);
        box(paint,104,108,0,32,9,43,.45);
        box(red,120,101,0,1.4,3,34,.5);
        box(alloy,120.6,98,0,1,4,6,.3);
    }
    return model;
}
// Software depth buffer keeps the offline file usable without WebGL or a CDN.
function excelRender(model, paint, angle, tilt, zoom, width, height) {
    const {sin,cos,sqrt,max,min,abs,exp,pow}=Math;
    const pixels=new Uint32Array(width*height), depth=new Float32Array(pixels.length);
    const ca=cos(angle),sa=sin(angle),ce=cos(tilt),se=sin(tilt);
    const cargo=model.some(g=>g.p[0][0]>100);
    const scale=min(width/(cargo?253:207),height/(cargo?171:150+15*abs(sa)**6+16*se*abs(sa)))*zoom;
    const rgb=(r,g,b)=>(255<<24)|(min(255,b)<<16)|(min(255,g)<<8)|min(255,r);
    for(let i=0;i<height;i++){
        const y=i/height, value=200+24*y+10*exp(-((y-.62)**2)*24);
        pixels.fill(rgb(value-4,value,value+8),i*width,(i+1)*width);
    }
    const ox=width*.5-(cargo?10:0)*ca*scale-9*sa*ca*scale, centerY=height*.5-(cargo?10:0)*sa*se*scale-(1.5+5*abs(sa)**4)*scale,oy=centerY+scale*61*ce;
    for(const [x,r,w,strength] of [[1,94,28,.14],[0,75,15,.16],[-66,20,8,.55],[66,20,8,.55],[22,18,15,.25]]){
        const h=max(.07,se), ry=scale*(abs(sa)*r+w)*h+4;
        const yc=centerY+(61*ce+x*sa*se)*scale/(1-(x*sa*ce-61*se)/420);
        for(let j=max(0,Math.floor(yc-ry*2));j<min(height,yc+2*ry);j++){
            const rj=(j-centerY)/scale; const v=(rj*(1+61*se/420)-61*ce)/(se+rj*ce/420);
            for(let i=0;i<width;i++){
                const u=(i-ox)*(1-(v*ce-61*se)/420)/scale, a=(ca*u+sa*v-x)/r,b=(ca*v-sa*u)/w;
                const q=a*a+b*b;
                if(q>4)continue;
                const d=1-strength*exp(-q*1.65),k=i+j*width,p=pixels[k];
                pixels[k]=rgb((p&255)*d,((p>>8)&255)*d,((p>>16)&255)*d);
            }
        }
    }
    // A shared studio light probe with a strip light, ceiling softbox and rim.
    const mats=excelRender.cache ||= new Map();
    function material(key) {
        const id=key==="paint"?paint:key; if(mats.has(id))return mats.get(id);
        const body=key==="paint", hex=body?paint:key, col=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
        const map=new Uint32Array(128*128);
        const gloss=body?.84:hex==="#adb4bd"||hex==="#d0d6dd"?.85:hex==="#29292d"||hex==="#1c1e21"?.095:.29;
        for(let j=0;j<128;j++)for(let i=0;i<128;i++){
            const x=i/63.5-1,y=j/63.5-1,z=sqrt(max(0,1-x*x-y*y));
            const l=max(0,-.46*x+.78*y+.41*z);
            const diffuse=.58+.32*l+.16*y+.12*max(0,x);
            const strip=exp(-pow((y-.41+.21*x)/.045,2)-pow((x+.34)/.52,4));
            const high=exp(-pow((y-.62+.12*x)/.19,2)-pow((x+.26)/.72,4));
            const edge=exp(-pow((x-.71+.17*y)/.087,2)-pow((y-.07)/.57,4));
            const spec=gloss*(49*strip+49*high+80*edge+57*pow(1-z,3)+22*exp(-pow((y+.26)/.08,2)));
            const c=col.map((v,k)=>v*diffuse+spec*(1-.45*v/255)*(1+.035*k));
            map[i+j*128]=key==="light"?rgb(229,251,255):rgb(...c);
        }
        mats.set(id,map);
        return map;
    }
    const V=new Float32Array(36000);
    for(const group of model) {
        const {p,normal,idx,mat}=group, lut=material(mat);
        for(let j=0;j<p.length;j++){
            const a=j*5,x=p[j][0],y=p[j][1]-61,z=p[j][2],d=x*sa+z*ca;
            const n=normal[j],nd=n[0]*sa+n[2]*ca, sign=n[1]*se+nd*ce<0?-1:1;
            const lens=scale/(1-(d*ce+y*se)/420);
            V[a]=ox+(x*ca-z*sa)*lens;
            V[a+1]=centerY+(d*se-y*ce)*lens;
            V[a+2]=200+d*ce+y*se;
            V[a+3]=64+63*sign*(n[0]*ca-n[2]*sa);
            V[a+4]=64+63*sign*(n[1]*ce-nd*se);
        }
        for(let k=0;k<idx.length;k+=3){
            const a=idx[k]*5,b=idx[k+1]*5,c=idx[k+2]*5;
            const x=V[a],y=V[a+1],u=V[b]-x,v=V[b+1]-y,s=V[c]-x,t=V[c+1]-y;
            const det=u*t-v*s;
            if(abs(det)<.00001)continue;
            const x0=max(0,Math.ceil(x+min(0,u,s))),x1=min(width-1,Math.floor(x+max(0,u,s)));
            const y0=max(0,Math.ceil(y+min(0,v,t))),y1=min(height-1,Math.floor(y+max(0,v,t)));
            const da=t/det,db=-v/det;
            for(let j=y0;j<=y1;j++){
                let A=((x0-x)*t-(j-y)*s)/det,B=((j-y)*u-(x0-x)*v)/det;
                for(let i=x0;i<=x1;i++,A+=da,B+=db){
                    const C=1-A-B;
                    if(A<-.00001||B<-.00001||C<-.00001)continue;
                    const h=j*width+i,dist=C*V[a+2]+A*V[b+2]+B*V[c+2];
                    if(dist<=depth[h])continue;
                    depth[h]=dist;
                    const ix=(C*V[a+3]+A*V[b+3]+B*V[c+3])|0,iy=(C*V[a+4]+A*V[b+4]+B*V[c+4])|0;
                    pixels[h]=lut[ix+iy*128];
                }
            }
        }
    }
    // Depth-aware contact shadows at the fairing joints, saddle and wheel wells.
    if(width>600) {
        const taps=[];
        for(let i=0;i<18;i++){
            const a=i*2.4, r=1+scale*(1+8*i/18);
            taps.push([Math.round(cos(a)*r)+Math.round(sin(a)*r)*width, r/scale]);
        }
        for(let i=0;i<depth.length;i++){
            if(!depth[i]) continue;
            let occ=0;
            for(let j=0;j<taps.length;j++){
                const tap=taps[j],dz=depth[i+tap[0]]-depth[i];
                if(dz>tap[1]*.7&&dz<36)occ+=(1-dz/36);
            }
            const f=1-.043*occ,p=pixels[i];
            pixels[i]=rgb((p&255)*f,((p>>8)&255)*f,((p>>16)&255)*f);
        }
    }
    return new Uint8ClampedArray(pixels.buffer);
}
// Export indexed triangle meshes using glTF 2.0, metres and named material slots.
function excelGLB(model,paint,title) {
    const g={asset:{version:"2.0",generator:"Excel EV Studio"},scene:0,scenes:[{nodes:[0]}],
        nodes:[{mesh:0,name:title}],meshes:[{primitives:[]}],materials:[],buffers:[],bufferViews:[],accessors:[]};
    const parts=[],bins=new Map();
    let bytes=0;
    function add(a,type,range={}) {
        const view=g.bufferViews.push({buffer:0,byteOffset:bytes,byteLength:a.byteLength})-1;
        parts.push(a);bytes+=a.byteLength;
        return g.accessors.push({bufferView:view,componentType:type==="SCALAR"?5125:5126,type,
            count:a.length/(type==="SCALAR"?1:3),...range})-1;
    }
    for(const {p,normal,idx,mat} of model) {
        if(!bins.has(mat))bins.set(mat,{pos:[],norm:[],tri:[],min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]});
        const b=bins.get(mat),base=b.pos.length/3;
        let vol=0;
        for(let j=0;j<idx.length;j+=3) {
            const [x,y,z]=p[idx[j]], [a,d,e]=p[idx[j+1]], [s,t,u]=p[idx[j+2]];
            vol+=x*(d*u-e*t)+y*(e*s-a*u)+z*(a*t-d*s);
        }
        for(let j=0;j<p.length;j++)for(let k=0;k<3;k++){
            const v=Math.fround(p[j][k]/100);
            b.min[k]=Math.min(b.min[k],v);b.max[k]=Math.max(b.max[k],v);
            b.pos.push(v);
            b.norm.push((vol<0?-1:1)*(Math.hypot(...normal[j])<.01?Number(k===1):normal[j][k]));
        }
        for(let j=0;j<idx.length;j+=3)b.tri.push(base+idx[j],base+idx[j+(vol<0?2:1)],base+idx[j+(vol<0?1:2)]);
    }
    for(const [key,b] of bins){
        const hex=key==="paint"?paint:key==="light"?"#dcf7ff":key;
        const color=[1,3,5].map(i=>(parseInt(hex.slice(i,i+2),16)/255)**2.2);
        const isPaint=key==="paint";
        const material=g.materials.push({name:isPaint?"Body paint":key,doubleSided:true,
          emissiveFactor:key==="light"?color:[0,0,0],
          pbrMetallicRoughness:{baseColorFactor:[...color,1],metallicFactor:isPaint?0.32:0.12,roughnessFactor:isPaint?0.24:0.56}})-1;
        g.meshes[0].primitives.push({material,attributes:{
            POSITION:add(new Float32Array(b.pos),"VEC3",{min:b.min,max:b.max}),
            NORMAL:add(new Float32Array(b.norm),"VEC3")},indices:add(new Uint32Array(b.tri),"SCALAR")});
    }
    g.buffers.push({byteLength:bytes});
    let json=JSON.stringify(g);
    while(json.length%4) json+=" ";
    const meta=new TextEncoder().encode(json);
    return new Blob([new Uint32Array([0x46546c67,2,28+meta.length+bytes,meta.length,0x4e4f534a]),
        meta,new Uint32Array([bytes,0x004e4942]),...parts],{type:"model/gltf-binary"});
}

    const $ = id => document.getElementById(id);
    const money = n => n == null ? "Unavailable" : "₹" + n.toLocaleString("en-IN",{maximumFractionDigits:2});
    const signed = $("studio").dataset.login === "1";
    const city = "EV-CITY", prime = "EV-PRIME";
    const colours = {
        [city]: {Pearl:"#e6e9f1", Lagoon:"#279587", Ember:"#dd5831"},
        [prime]: {Graphite:"#383b44", Ocean:"#2761ae", Garnet:"#922744"}
    };
    const state = {model:city,paint:"Pearl",extras:[]};

    let rates={}, extras={}, token="", requestNo=0, sending=false;
    const modelName = m => m===city?"City":"Prime";
    const estimate = () => [state.model,...state.extras].reduce((a,k)=>a+rates[k],0);
    async function api(method,args={}) {
        const r=await frappe.call({method:"excelev.studio."+method,args,type:"POST"});
        if (r.exc || r.message==null) throw new Error("Request failed");
        return r.message;
    }

    const canvas=$("photo"), ctx=canvas.getContext("2d");
    let angle=-.61, tilt=.126, zoom=1, lamps=true, drag=null, previousKey="", geometry, frame=0;
    function paintBike(moving=false) {
        const key=[state.model,...state.extras,lamps].join("/");
        if(key!==previousKey){
            geometry=excelScooter(state.model===prime,state.extras,lamps);
            previousKey=key;
        }
        const w=moving?500:1280,h=moving?365:934;
        canvas.width=w;canvas.height=h;
        canvas.setAttribute("aria-label",modelName(state.model)+" in "+state.paint+". Drag or use arrow keys to turn.");
        const pixels=excelRender(geometry,colours[state.model][state.paint],angle,tilt,zoom,w,h);
        ctx.putImageData(new ImageData(pixels,w,h),0,0);
    }
    function rotate(dx,dy) {
        angle+=dx;
        tilt=Math.max(.05,Math.min(.72,tilt+dy));
        if(!frame)frame=requestAnimationFrame(()=>{frame=0;paintBike(!!drag);});
    }
    canvas.onpointerdown=e=>{
        if(drag)return;
        canvas.setPointerCapture(e.pointerId);
        drag={x:e.clientX,y:e.clientY,id:e.pointerId};
    };
    canvas.onpointermove=e=>{
        if(drag?.id!==e.pointerId)return;
        rotate((drag.x-e.clientX)*.012,(e.clientY-drag.y)*.006);
        drag.x=e.clientX;drag.y=e.clientY;
    };
    canvas.onlostpointercapture=()=>{drag=null;rotate(0,0);};
    canvas.onkeydown=e=>{
        const d={ArrowLeft:[-.25,0],ArrowRight:[.25,0],ArrowUp:[0,.08],ArrowDown:[0,-.08]}[e.key];
        if(d){e.preventDefault();rotate(...d);}
    };
    $("spinL").onclick=()=>rotate(-Math.PI/6,0);
    $("spinR").onclick=()=>rotate(Math.PI/6,0);
    $("restoreEV").onclick=()=>{angle=-.61;tilt=.126;zoom=1;$("zoomEV").textContent="Zoom +";paintBike();};
    $("zoomEV").onclick=()=>{zoom=zoom===1?1.35:1;$("zoomEV").textContent=zoom===1?"Zoom +":"Fit";paintBike();};
    $("lamps").onclick=()=>{lamps=!lamps;$("lamps").textContent=lamps?"Lights on":"Lights off";paintBike();};
    $("save3d").onclick=()=>{
        if(!geometry)return;
        const name=state.model+"-"+state.paint;
        const a=document.createElement("a");
        a.href=URL.createObjectURL(excelGLB(geometry,colours[state.model][state.paint],name));
        a.download=name+".glb";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000);
    };
    function total() {
        $("sum").textContent=money(estimate());
    }
    function choose(m,finish) {
        state.model=m;
        const paints=colours[m], isCity=m===city;
        state.paint=Object.hasOwn(paints,finish)?finish:Object.keys(paints)[0];
        $("modelTitle").textContent=modelName(m);
        $("finish").textContent=$("shade").textContent=state.paint;
        $("power").textContent=isCity?"1,500 W":"2,500 W";
        $("capacity").textContent=isCity?"2 kWh":"3 kWh";
        $("screen").textContent=isCity?"LCD":"Digital";
        $("studio").querySelector(".over span").textContent="EXCEL EV  /  "+(isCity?"01":"02");
        $("variants").innerHTML=[city,prime].map(code=>
            `<button class="variant" data-code="${code}" aria-pressed="${m===code}" ${rates[code]?"":"disabled"}><b>${modelName(code)}</b> ${money(rates[code])}</button>`).join("");
        $("variants").querySelectorAll("button").forEach(b=>b.onclick=()=>choose(b.dataset.code));
        $("paints").innerHTML=Object.entries(paints).map(([name,c])=>
            `<button title="${name}" aria-label="${name}" aria-pressed="${state.paint===name}" style="background:${c}"></button>`).join("");
        $("paints").querySelectorAll("button").forEach(b=>b.onclick=()=>choose(m,b.title));
        paintBike();
        total();
    }
    function guide() {
        const priority=$("priority").value;
        const m=priority==="price"?(rates[city]<=rates[prime]?city:prime):prime;
        $("advice").textContent="Our pick · "+modelName(m)+" — "+({
            price:"the lower list price saves "+money(Math.abs(rates[prime]-rates[city]))+".",
            battery:"3 kWh capacity, compared with 2 kWh on City.",
            power:"a 2,500 W motor, compared with 1,500 W on City."
        })[priority];
        $("pick").textContent="Choose "+modelName(m);
        $("pick").onclick=()=>{choose(m);$("build").scrollIntoView({behavior:"smooth"});};
    }
    function savings() {
        const fields=["km","days","fuel","mileage","tariff","wh"].map($);
        if (fields.some(x=>!x.value || !x.validity.valid)) {
            $("saving").textContent="—"; $("costs").textContent="Check all six values."; return;
        }
        const [km,days,fuel,mileage,tariff,wh]=fields.map(x=>Number(x.value));
        const petrol=km*days*fuel/mileage, electric=km*days*wh*tariff/1000;
        $("sLabel").textContent=petrol>=electric?"Estimated annual savings":"Estimated annual extra cost";
        $("saving").textContent=money(Math.round(Math.abs(petrol-electric)*12));
        $("costs").textContent="Monthly petrol "+money(petrol)+"  /  Charging "+money(electric);
    }
    async function times() {
        const n=++requestNo, day=$("rideDay"), slot=$("slot"), ride=$("includeRide").checked;
        $("booking").hidden=!ride;
        day.required=slot.required=ride;
        day.disabled=slot.disabled=!ride;
        slot.replaceChildren();
        $("availability").textContent="";
        $("sendEV").disabled=ride || sending;
        if (!ride || !day.value || !day.validity.valid) return;
        $("availability").textContent="Checking availability…";
        try {
            const options=await api("slots",{model:state.model,date:day.value});
            if (n!==requestNo) return;
            options.forEach(t=>slot.add(new Option(t,t)));
            $("availability").textContent=options.length?"Select a start time.":"No slots. Change date or untick the ride.";
            $("sendEV").disabled=!options.length || sending;
        } catch {if (n===requestNo) $("availability").textContent="Cannot load slots. Try another date.";}
    }
    let contactRequest = 0;
    async function openForm(ride) {
        const request = ++contactRequest;
        $("summary").textContent=[modelName(state.model),state.paint,...state.extras.map(k=>extras[k]),money(estimate())].join(" · ");
        $("buyer").hidden=true; $("auth").hidden=signed; $("receipt").hidden=true;
        $("failure").textContent="";
        $("dialogTitle").textContent="Your quotation";
        $("includeRide").checked=ride;
        if (!signed) {
            try {sessionStorage.setItem("excel.build",JSON.stringify({...state,ride}));} catch {}
        }
        $("checkout").showModal();
        if (!signed) return;
        $("dialogTitle").textContent="Checking contact details…";
        try {
            const contact = await api("my_contact");
            if (request !== contactRequest || !$("checkout").open) return;
            for (const key of ["full", "mobile"]) {
                const input = $("buyer").elements[key];
                input.value = contact[key] || "";
                input.readOnly = Boolean(input.value);
            }
            $("dialogTitle").textContent="Your quotation";
            if (contact.full || contact.mobile) {
                $("summary").textContent += " · Saved details from your account. Contact sales for corrections.";
            }
            $("buyer").hidden=false;
            times();
        } catch {
            if (request === contactRequest) {
                $("dialogTitle").textContent="Cannot load contact details. Retry or contact sales.";
            }
        }
    }
    async function submit(e) {
        e.preventDefault();
        if (sending) return;
        sending=true;
        $("sendEV").disabled=true;
        $("failure").textContent="";
        const form=$("buyer").elements;
        const payload={...state,token,estimate:estimate(),name:form.full.value.trim(),
            phone:form.mobile.value.trim(),ride:$("includeRide").checked,date:$("rideDay").value,time:$("slot").value};
        try {
            const r=await api("request_quote",{payload:JSON.stringify(payload)});
            $("buyer").hidden=true;
            $("dialogTitle").textContent="Request received";
            $("thanks").textContent=r.reference+" · Your draft quotation is with our sales team."+
                (r.booked?" Your test ride is pending confirmation.":"");
            $("receipt").hidden=false;
            $("buyer").reset();
            token=newToken();
        } catch {
            $("failure").textContent="Request unconfirmed. Review the details and retry the same request. Check with sales if unsure.";
        } finally {
            sending=false;
            $("sendEV").disabled=false;
        }
    }
    function newToken() {
        return Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,"0")).join("");
    }
    async function init() {
        paintBike();
        $("goQuote").disabled=$("tryRide").disabled=$("pick").disabled=true;
        $("running").oninput=savings;
        savings();
        try {
            const data=await api("catalogue");
            rates=data.rates; extras=data.extras;
            if (!rates[city] || !rates[prime]) throw new Error();
            let saved;
            try {
                saved=JSON.parse(sessionStorage.getItem("excel.build"));
                sessionStorage.removeItem("excel.build");
            } catch {}
            $("cityPrice").textContent=money(rates[city]);
            $("primePrice").textContent=money(rates[prime]);
            for (const code of ["EV-BOX","EV-REST","EV-SEAT","EV-MAT"]) {
                const label=extras[code];
                const line=document.createElement("label"), box=document.createElement("input"), price=document.createElement("span");
                line.className="rowEV";box.type="checkbox";box.disabled=!rates[code];
                if (!rates[code]) line.title="Add a Standard Selling price first";
                price.textContent=money(rates[code]);
                line.append(box,label,price);$("addons").append(line);
                box.onchange=()=>{
                    state.extras=state.extras.filter(k=>k!==code);
                    if (box.checked) state.extras.push(code);
                    total();
                    paintBike();
                };
                if (rates[code] && saved?.extras?.includes(code)) {box.checked=true;state.extras.push(code);}
            }
            choose(saved?.model===prime?prime:city,saved?.paint);
            guide();
            $("priority").onchange=guide;
            $("rideDay").min=data.today;
            const d=new Date(data.today+"T00:00:00Z");
            d.setUTCDate(d.getUTCDate()+1);
            $("rideDay").defaultValue=d.toISOString().slice(0,10);
            d.setUTCDate(d.getUTCDate()+29);
            $("rideDay").max=d.toISOString().slice(0,10);
            $("rideDay").onchange=$("includeRide").onchange=times;
            $("goQuote").onclick=()=>openForm(false);
            $("tryRide").onclick=()=>openForm(true);
            $("dismiss").onclick=$("doneEV").onclick=()=>{if(!sending) $("checkout").close();};
            $("checkout").oncancel=e=>{if(sending)e.preventDefault();};
            $("buyer").onsubmit=submit;
            token=newToken();
            $("goQuote").disabled=$("tryRide").disabled=$("pick").disabled=false;
            if (saved && signed) openForm(!!saved.ride);
        } catch {
            $("catalogueError").textContent="Cannot load the studio. Check Standard Selling INR prices for both models and reload.";
        }
    }
    if(document.readyState==="complete") init(); else window.addEventListener("load",init);
})();
