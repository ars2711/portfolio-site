// Simple Behance carousel: uses window.BEHANCE (array of {title,url,thumb})
(function(){
  function initCarousel(){
    try{
      var data = window.BEHANCE || [];
      if(!data || !data.length) return;
      var track = document.querySelector('.behance-carousel-track');
      var prev = document.querySelector('.behance-prev');
      var next = document.querySelector('.behance-next');
      var dotsWrap = document.querySelector('.behance-dots');
      if(!track) return;

      var projects = data.slice(0, 8);
      track.innerHTML = '';
      if (dotsWrap) dotsWrap.innerHTML = '';

      var cells = [];
      var dots = [];

      projects.forEach(function(p, idx){
        var a = document.createElement('a');
        a.href = p.url || '#';
        a.target = '_blank';
        a.rel = 'noreferrer';
        a.className = 'behance-card block overflow-hidden rounded-2xl border border-slate-200 bg-white/90 shadow-sm transition hover:-translate-y-1 hover:shadow-lg dark:border-slate-700 dark:bg-slate-900/80';

        if (p.thumb) {
          var img = document.createElement('img');
          img.alt = p.title || '';
          img.className = 'w-full h-44 object-cover';
          img.src = p.thumb;
          a.appendChild(img);
        } else {
          var fallback = document.createElement('div');
          fallback.className = 'w-full h-44 bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-sm text-slate-600 dark:text-slate-300';
          fallback.textContent = p.title || 'Project';
          a.appendChild(fallback);
        }

        var caption = document.createElement('div');
        caption.className = 'px-3 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200';
        caption.textContent = p.title || '';
        a.appendChild(caption);

        var cell = document.createElement('div');
        cell.className = 'snap-start min-w-[220px] w-[220px] flex-shrink-0';
        cell.appendChild(a);
        track.appendChild(cell);
        cells.push(cell);

        if (dotsWrap) {
          var dot = document.createElement('button');
          dot.type = 'button';
          dot.className = 'behance-dot';
          dot.setAttribute('aria-label', 'Go to ' + (p.title || ('project ' + (idx + 1))));
          dot.addEventListener('click', function(){ goTo(idx, true); });
          dotsWrap.appendChild(dot);
          dots.push(dot);
        }
      });

      if (!cells.length) return;

      var current = 0;
      var timer = null;

      function updateDots(){
        dots.forEach(function(dot, i){ dot.classList.toggle('active', i === current); });
      }

      function goTo(index, manual){
        current = (index + cells.length) % cells.length;
        var target = cells[current];
        if (target) {
          track.scrollTo({ left: target.offsetLeft, behavior: manual ? 'smooth' : 'smooth' });
        }
        updateDots();
        restartTimer();
      }

      function restartTimer(){
        if (timer) clearInterval(timer);
        timer = setInterval(function(){ goTo(current + 1, false); }, 6000);
      }

      if (prev) prev.addEventListener('click', function(){ goTo(current - 1, true); });
      if (next) next.addEventListener('click', function(){ goTo(current + 1, true); });

      track.addEventListener('mouseenter', function(){ if (timer) clearInterval(timer); });
      track.addEventListener('mouseleave', restartTimer);

      var raf = null;
      track.addEventListener('scroll', function(){
        if (raf) cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function(){
          var scrollLeft = track.scrollLeft;
          var nearest = 0;
          var min = Number.POSITIVE_INFINITY;
          cells.forEach(function(cell, idx){
            var diff = Math.abs(cell.offsetLeft - scrollLeft);
            if (diff < min) {
              min = diff;
              nearest = idx;
            }
          });
          if (nearest !== current) {
            current = nearest;
            updateDots();
          }
        });
      });

      goTo(0, true);
    }catch(e){ console.warn('Behance carousel error', e); }
  }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initCarousel);
  else initCarousel();
})();
