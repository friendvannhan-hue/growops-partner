import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {legacyGroupMap,legacyTarget,activeGroup,setupServicesNav} from '../services-nav.mjs';

const html=readFileSync(new URL('../dich-vu/index.html',import.meta.url),'utf8');
const groupIds=[...html.matchAll(/<section class="svc-group[^"]*" id="([^"]+)"/g)].map(m=>m[1]);

test('danh mục có 20 dịch vụ trong 7 nhóm, nhóm đối tác Quýt Bio đứng cuối và tách riêng',()=>{
  assert.deepEqual(groupIds,['ban-hang','giu-khach','zalo','chien-dich','noi-dung','dao-tao','doi-tac-quyt-bio']);
  assert.equal([...html.matchAll(/<article class="svc-card">/g)].length,20);
  const partner=html.slice(html.indexOf('id="doi-tac-quyt-bio"'));
  assert.match(html,/<section class="svc-group svc-group--partner" id="doi-tac-quyt-bio"/);
  assert.equal([...partner.matchAll(/<article class="svc-card">/g)].length,3);
  assert.equal([...partner.matchAll(/svc-badge--partner">Đối tác</g)].length,3);
  assert.equal([...partner.matchAll(/href="https:\/\/quytbio.com\/"/g)].length,3);
  assert.ok(partner.includes('đối tác của GrowOps'));
  // Dịch vụ GrowOps không dẫn sang Quýt Bio
  const own=html.slice(0,html.indexOf('id="doi-tac-quyt-bio"'));
  assert.equal(own.includes('quytbio.com/"'),false);
});

test('6 dịch vụ anh bổ sung đều có mặt, dịch vụ cũ không bị mất, giá đều ghi "Liên hệ"',()=>{
  for(const title of [
    'Thiết kế website bán hàng trên Haravan',
    'Đào tạo &amp; hỗ trợ sử dụng CNVCDP, Haravan, Sapo',
    'Thiết kế workflow chiến dịch tăng trưởng doanh số',
    'Tư vấn chiến lược Private Traffic &amp; hạ tầng e-commerce',
    'Thiết kế Zalo Mini App &amp; setup minigame',
    'Triển khai hạ tầng Private Traffic System',
    'Vận hành giải pháp CNVCDP','Vận hành cửa hàng Haravan','Thiết kế Landing Page','Thiết kế ảnh sản phẩm đăng sàn TMĐT',
    'Khởi tạo và xác thực Tích vàng Zalo OA','Vận hành kênh Zalo OA','Content Social Manager',
    'Thiết kế banner / poster / đăng social','Quản lý kênh Social','Phân tích dữ liệu &amp; hiệu quả vận hành','Tư vấn &amp; ứng dụng AI',
  ]) assert.ok(html.includes(`<h3>${title}</h3>`),title);
  assert.equal([...html.matchAll(/class="svc-price">Giá <b>Liên hệ<\/b>/g)].length,20);
  assert.equal([...html.matchAll(/class="svc-cta" href="https:\/\/zalo.me\/0967347781"/g)].length,17);
  assert.equal(/\d[\d.,]*\s?(đ|k|tr|triệu|VNĐ)(?!\p{L})/iu.test(html.replace(/<[^>]+>/g,' ')),false);
  assert.equal([...html.matchAll(/class="svc-badge">Mới</g)].length,3);
  assert.equal([...html.matchAll(/class="svc-step">Bước \d/g)].length,3);
});

test('ô nhu cầu và thanh chuyển nhanh trỏ đúng tới từng nhóm',()=>{
  const needs=[...html.matchAll(/class="svc-need" href="#([^"]+)"/g)].map(m=>m[1]);
  const jumps=[...html.matchAll(/<a href="#([^"]+)" data-svc-jump-link>/g)].map(m=>m[1]);
  assert.deepEqual(needs,groupIds);
  assert.deepEqual(jumps,groupIds);
});

test('menu cả 4 trang có "Trang chủ" đứng đầu',()=>{
  for(const [page,href] of [['index.html','./'],['dich-vu/index.html','../'],['giai-phap/index.html','../'],['social-media-manager-da-kenh/index.html','../']]){
    const source=readFileSync(new URL(`../${page}`,import.meta.url),'utf8');
    const nav=source.match(/<nav class="primary-nav"[^>]*>([\s\S]*?)<\/nav>/)[1];
    const first=nav.match(/<a [^>]*>[^<]*<\/a>/)[0];
    assert.ok(first.includes(`href="${href}"`)&&first.includes('>Trang chủ</a>'),page);
  }
});

test('link cũ ?nhom= của bộ lọc trước đây vẫn dẫn tới nhóm mới có thật',()=>{
  for(const id of Object.values(legacyGroupMap)) assert.ok(groupIds.includes(id),id);
  assert.equal(legacyTarget('https://x.vn/dich-vu/?nhom=zalo'),'zalo');
  assert.equal(legacyTarget('https://x.vn/dich-vu/?nhom=cdp'),'giu-khach');
  assert.equal(legacyTarget('https://x.vn/dich-vu/?nhom=toString'),null);
  assert.equal(legacyTarget('https://x.vn/dich-vu/'),null);
  assert.equal(legacyTarget('không phải url'),null);
});

test('nhóm đang xem là nhóm cuối cùng đã cuộn qua vạch',()=>{
  const tops=[['a',-500],['b',-20],['c',400]];
  assert.equal(activeGroup(tops,120),'b');
  assert.equal(activeGroup(tops,-600),null);
  assert.equal(activeGroup(tops,900),'c');
});

test('setupServicesNav tô đậm nhóm đang xem, cuộn tới nhóm từ link cũ và không chạy hai lần',()=>{
  class El {
    constructor(attrs={}){this.attrs=new Map(Object.entries(attrs));this.dataset={};this.top=0;}
    getAttribute(k){return this.attrs.has(k)?this.attrs.get(k):null;}
    setAttribute(k,v){this.attrs.set(k,String(v));}
    removeAttribute(k){this.attrs.delete(k);}
    getBoundingClientRect(){return{top:this.top,bottom:this.top+50,left:0,right:100};}
  }
  const links=['#x','#y'].map(href=>new El({href}));
  const track=new El();track.scrollWidth=100;track.clientWidth=100;
  const bar=new El();bar.top=0;bar.querySelectorAll=()=>links;bar.querySelector=()=>track;
  const gx=new El();gx.id='x';gx.top=-400;const gy=new El();gy.id='y';gy.top=500;
  let scrolled=null;gy.scrollIntoView=()=>{scrolled='y';};
  const root={querySelector:()=>bar,querySelectorAll:()=>[gx,gy],getElementById:id=>({x:gx,y:gy})[id]};
  const handlers={};
  const view={location:{href:'https://x.vn/dich-vu/?nhom=y',hash:''},addEventListener:(t,h)=>{handlers[t]=h;},requestAnimationFrame:f=>f()};
  legacyGroupMap.y='y';
  try{
    const api=setupServicesNav(root,view);
    assert.equal(scrolled,'y');
    assert.equal(api.getActive(),'x');
    assert.equal(links[0].getAttribute('aria-current'),'true');
    assert.equal(links[1].getAttribute('aria-current'),null);
    gy.top=40;handlers.scroll();
    assert.equal(api.getActive(),'y');
    assert.equal(links[0].getAttribute('aria-current'),null);
    assert.equal(links[1].getAttribute('aria-current'),'true');
    assert.equal(setupServicesNav(root,view),null);
  }finally{delete legacyGroupMap.y;}
});
