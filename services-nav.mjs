// Trang Dịch vụ (01/12/2026): danh mục chia theo nhu cầu, chuyển nhóm bằng liên kết neo (#ban-hang, #zalo...).
// Không có JS thì liên kết neo vẫn chạy. JS chỉ thêm 2 việc:
// 1) Link cũ dạng ?nhom=zalo (bộ lọc trước đây) vẫn đưa khách tới đúng nhóm mới.
// 2) Thanh chuyển nhanh dính trên đầu tô đậm nhóm đang xem.

export const legacyGroupMap = {
  cdp: 'giu-khach',
  private: 'giu-khach',
  website: 'ban-hang',
  zalo: 'zalo',
  social: 'noi-dung',
  analytics: 'chien-dich',
  ai: 'chien-dich',
};

export function legacyTarget(href) {
  try {
    const value = new URL(href).searchParams.get('nhom');
    return value && Object.prototype.hasOwnProperty.call(legacyGroupMap, value) ? legacyGroupMap[value] : null;
  } catch {
    return null;
  }
}

// Nhóm đang xem = nhóm cuối cùng có mép trên đã đi qua vạch (ngay dưới thanh dính).
// Chưa cuộn tới nhóm nào (còn ở màn đầu) thì không tô nhóm nào.
export function activeGroup(tops, line) {
  let current = null;
  for (const [id, top] of tops) if (top <= line) current = id;
  return current;
}

export function setupServicesNav(root = document, view = globalThis) {
  const bar = root.querySelector('[data-svc-jump]');
  const groups = [...root.querySelectorAll('[data-svc-group]')];
  if (!bar || !groups.length || bar.dataset.navReady === 'true') return null;
  bar.dataset.navReady = 'true';
  const links = [...bar.querySelectorAll('[data-svc-jump-link]')];
  const track = bar.querySelector('.svc-jump-track');

  const target = view.location && legacyTarget(view.location.href);
  if (target && !view.location.hash) {
    const node = root.getElementById?.(target);
    if (node) node.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  let current = null;
  const sync = () => {
    // Vạch tính theo vị trí thanh KHI ĐÃ DÍNH (top của sticky + chiều cao thanh), không theo vị trí hiện tại,
    // để lúc còn ở màn đầu không tô nhầm nhóm 1.
    const rect = bar.getBoundingClientRect();
    const stickyTop = parseFloat(view.getComputedStyle?.(bar).top);
    const line = (Number.isFinite(stickyTop) ? stickyTop + (rect.bottom - rect.top) : rect.bottom) + 24;
    const id = activeGroup(groups.map(g => [g.id, g.getBoundingClientRect().top]), line);
    if (id === current) return;
    current = id;
    links.forEach(link => {
      const on = link.getAttribute('href') === `#${id}`;
      if (on) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
      if (on && track && track.scrollWidth > track.clientWidth) {
        const a = link.getBoundingClientRect();
        const b = track.getBoundingClientRect();
        if (a.left < b.left || a.right > b.right) track.scrollLeft += a.left - b.left - 16;
      }
    });
  };
  let queued = false;
  const onScroll = () => {
    if (queued) return;
    queued = true;
    (view.requestAnimationFrame || setTimeout)(() => { queued = false; sync(); });
  };
  view.addEventListener?.('scroll', onScroll, { passive: true });
  view.addEventListener?.('resize', onScroll, { passive: true });
  sync();
  return { sync, getActive: () => current };
}

if (typeof document !== 'undefined') setupServicesNav();
