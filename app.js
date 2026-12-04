// Анимации и мелочи интерфейса. Корзина и каталог живут в cart.js и catalog.js.
(function () {
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = matchMedia("(pointer: fine)").matches;
  var lite = matchMedia("(max-width: 860px), (hover: none)").matches;
  var cfg = window.SHOP_CONFIG || {};
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };

  $$(".tg-link").forEach(function (a) { if (cfg.telegram) a.href = cfg.telegram; });
  $$(".tel-link").forEach(function (a) { if (cfg.phone) a.href = "tel:" + cfg.phone; });

  var lastY = 0;
  addEventListener("scroll", function () {
    $(".header").classList.toggle("hide", scrollY > lastY && scrollY > 300);
    lastY = scrollY;
  }, { passive: true });

  /* ===================== ГЛАВНЫЙ ЭКРАН ===================== */
  var G = !!window.gsap && !reduce;
  var heroFx = fine && !lite && !reduce;

  var hero = $(".hero");
  var showcase = $(".showcase");
  var picks = $(".showcase-picks");
  var scene = $(".showcase-scene");
  var photo = $(".showcase-photo");
  var name = $(".showcase-name");
  var brand = $(".showcase-brand");
  var notes = $(".showcase-notes");
  var back = $(".showcase-back");
  var scents = $$(".showcase-picks button");
  var active = scents[0];
  var isOpen = false;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rand(a, b) { return a + Math.random() * (b - a); }

  scents.forEach(function (item) {
    var image = item.querySelector("img");
    item.style.setProperty("--reflection", 'url("' + image.getAttribute("src") + '")');
    var box = item.querySelector(".pick-photo");
    var light = document.createElement("span");
    light.className = "pick-light"; light.setAttribute("aria-hidden", "true");
    var shade = document.createElement("span");
    shade.className = "pick-shade"; shade.setAttribute("aria-hidden", "true");
    box.appendChild(light); box.appendChild(shade);
  });

  var sceneLight = document.createElement("span");
  sceneLight.className = "scene-light"; sceneLight.setAttribute("aria-hidden", "true");
  scene.insertBefore(sceneLight, photo);

  var copyParts = [brand, $(".showcase-description"), $(".showcase-facts")];
  var infoParts = copyParts.concat([$(".showcase-link"), $(".showcase-controls")]);

  showcase.hidden = true;
  $(".showcase-controls").hidden = false;
  picks.hidden = false;
  if (G) gsap.set(photo, { transformOrigin: "50% 100%" });

  function setName(text) {
    name.setAttribute("aria-label", text);
    name.innerHTML = "";
    text.split("").forEach(function (ch) {
      var s = document.createElement("span");
      s.className = "ch"; s.setAttribute("aria-hidden", "true");
      s.textContent = ch === " " ? "\u00a0" : ch;
      name.appendChild(s);
    });
  }

  function showScent(pick) {
    active = pick;
    var title = pick.querySelector(".pick-name").textContent;
    showcase.dataset.scent = pick.dataset.scent;
    setName(title);
    brand.textContent = pick.dataset.brand;
    $(".showcase-description").textContent = pick.dataset.description;
    $(".showcase-type").textContent = pick.dataset.type;
    $(".showcase-family").textContent = pick.dataset.family;
    notes.textContent = pick.dataset.notes;
    photo.src = pick.querySelector("img").src;
    photo.alt = "Флакон " + pick.dataset.brand + " " + title;
  }

  function hardReset() {
    isOpen = false;
    showcase.hidden = true;
    hero.classList.remove("is-open");
    picks.hidden = false;
  }

  var pointer = { tx: 0, ty: 0, x: 0, y: 0, tcx: .5, tcy: .45, cx: .5, cy: .45, inside: false };
  var geo = { W: 1, H: 1 };
  var state = scents.map(function (b) {
    return { b: b, img: b.querySelector("img"), on: 0, h: 0, tilt: 0, fx: 0, fy: 0, ph: rand(0, 6.28), x: 0, y: 0, w: 1, hh: 1, c: .5 };
  });
  var dust = null, awake = false, inView = true, qx = null, qy = null;

  function measure() {
    geo.W = picks.offsetWidth || 1; geo.H = picks.offsetHeight || 1;
    state.forEach(function (s) {
      s.x = s.b.offsetLeft; s.y = s.b.offsetTop; s.w = s.b.offsetWidth || 1; s.hh = s.b.offsetHeight || 1;
      s.c = (parseFloat(getComputedStyle(s.b).getPropertyValue("--centre")) || 50) / 100;
    });
    if (dust) dust.resize();
  }

  function resetNiches() {
    state.forEach(function (s) {
      s.on = 0; s.h = 0;
      s.img.style.transform = heroFx ? "translate3d(" + (pointer.x * 7).toFixed(2) + "px," + (pointer.y * 4).toFixed(2) + "px,0)" : "";
      s.b.style.setProperty("--h", "0");
      s.b.style.setProperty("--lift", "0");
    });
  }

  function step(t) {
    var p = pointer, moving = false;
    p.x += (p.tx - p.x) * .07; p.y += (p.ty - p.y) * .07;
    p.cx += (p.tcx - p.cx) * .12; p.cy += (p.tcy - p.cy) * .12;
    if (Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) + Math.abs(p.tcx - p.cx) + Math.abs(p.tcy - p.cy) > .0008) moving = true;

    picks.style.transform = "perspective(1600px) rotateX(" + (-p.y * 1.2).toFixed(3) + "deg) rotateY(" + (p.x * 1.6).toFixed(3) +
      "deg) translate3d(" + (-p.x * 12).toFixed(2) + "px," + (-p.y * 7).toFixed(2) + "px,0) scale(1.035)";
    picks.style.setProperty("--cx", (p.cx * 100).toFixed(2) + "%");
    picks.style.setProperty("--cy", (p.cy * 100).toFixed(2) + "%");
    var bx = p.x * 7, by = p.y * 4;
    picks.style.setProperty("--bx", bx.toFixed(2) + "px");
    var mx = p.cx * geo.W, my = p.cy * geo.H;

    state.forEach(function (s) {
      s.h += (s.on - s.h) * .085;
      if (Math.abs(s.on - s.h) < .001) s.h = s.on;
      var dx = p.inside ? clamp((mx - (s.x + s.w * s.c)) / s.w, -1.6, 1.6) : 0;
      var dy = p.inside ? clamp((my - (s.y + s.hh * .46)) / s.hh, -1, 1) : 0;
      var tt = clamp(-dx * 11, -13, 13), tfx = dx * s.w * .14, tfy = dy * s.hh * .1;
      s.tilt += (tt - s.tilt) * .08; s.fx += (tfx - s.fx) * .08; s.fy += (tfy - s.fy) * .08;
      if (s.h !== s.on || s.h > 0 || Math.abs(tt - s.tilt) > .02 || Math.abs(tfx - s.fx) > .1 || Math.abs(tfy - s.fy) > .1) moving = true;

      var lift = s.h * s.hh * (.026 + Math.sin(t * 1.7 + s.ph) * .008);
      var sc = 1 + s.h * .085;
      s.img.style.transform = "translate3d(" + bx.toFixed(2) + "px," + (by - lift).toFixed(2) + "px,0) scale(" + sc.toFixed(4) + ")";
      var st = s.b.style;
      st.setProperty("--h", s.h.toFixed(3));
      st.setProperty("--lift", lift.toFixed(2));
      st.setProperty("--tilt", s.tilt.toFixed(2) + "deg");
      st.setProperty("--fx", s.fx.toFixed(1) + "px");
      st.setProperty("--fy", s.fy.toFixed(1) + "px");
    });
    return moving;
  }

  function tick(now) {
    if (isOpen || !inView || document.hidden) { awake = false; return; }
    var t = now / 1000, moving = step(t);
    if (dust) { dust.draw(t); moving = true; }
    if (moving) requestAnimationFrame(tick); else awake = false;
  }
  function wake() { if (heroFx && !awake) { awake = true; requestAnimationFrame(tick); } }

  function createDust() {
    var cv = document.createElement("canvas");
    cv.className = "pick-dust"; cv.setAttribute("aria-hidden", "true");
    picks.appendChild(cv);
    var c = cv.getContext("2d"), dpr = Math.min(devicePixelRatio || 1, 2), motes = [];
    function spawn(mt, fresh) {
      mt.u = rand(-1, 1);
      mt.v = fresh ? rand(0, 1) : (Math.random() < .5 ? rand(0, .12) : rand(.88, 1));
      mt.du = rand(-.0012, .0012); mt.dv = rand(-.0009, .0009);
      mt.r = rand(.4, 1.6); mt.tw = rand(0, 6.28); mt.z = rand(.3, 1.4); mt.sp = rand(.6, 2.2);
      return mt;
    }
    state.forEach(function (s) { for (var k = 0; k < 22; k++) motes.push(spawn({ s: s }, true)); });
    return {
      resize: function () {
        cv.width = Math.round(geo.W * dpr); cv.height = Math.round(geo.H * dpr);
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
      },
      draw: function (t) {
        c.clearRect(0, 0, geo.W, geo.H);
        c.globalCompositeOperation = "lighter";
        c.fillStyle = "#ffeccc";
        for (var i = 0; i < motes.length; i++) {
          var mt = motes[i], s = mt.s, boost = 1 + s.h * 1.5;
          mt.du = clamp(mt.du + rand(-1, 1) * .00008, -.0016, .0016);
          mt.u += mt.du * boost; mt.v += mt.dv * boost;
          if (mt.u < -1 || mt.u > 1 || mt.v < 0 || mt.v > 1) spawn(mt, false);
          var top = s.y + s.hh * .12, depth = mt.v * s.hh * .66;
          var cx = s.x + s.w * s.c - Math.tan(s.tilt * Math.PI / 180) * depth;
          var half = s.w * (.05 + .25 * mt.v);
          var x = cx + mt.u * half + pointer.x * mt.z * 10;
          var y = top + depth + pointer.y * mt.z * 6;
          var a = (.12 + s.h * .75) * (1 - mt.u * mt.u) * Math.sin(Math.PI * mt.v) * (.45 + .55 * Math.sin(t * mt.sp + mt.tw));
          if (a <= .01) continue;
          c.globalAlpha = Math.min(a, 1);
          c.beginPath(); c.arc(x, y, mt.r * (.7 + mt.z * .5), 0, 6.283); c.fill();
        }
        c.globalAlpha = 1;
        c.globalCompositeOperation = "source-over";
      }
    };
  }

  if (heroFx) {
    picks.classList.add("fx-on");
    if (!lite) dust = createDust();
    measure();
    new ResizeObserver(function () { measure(); wake(); }).observe(picks);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) { inView = entries[0].isIntersecting; if (inView) wake(); }).observe(picks);
    }
    document.addEventListener("visibilitychange", wake);

    if (G) {
      qx = gsap.quickTo(scene, "x", { duration: 1, ease: "power3" });
      qy = gsap.quickTo(scene, "y", { duration: 1, ease: "power3" });
    }

    hero.addEventListener("mousemove", function (e) {
      pointer.tx = (e.clientX / innerWidth - .5) * 2;
      pointer.ty = (e.clientY / innerHeight - .5) * 2;
      if (isOpen) {
        if (qx) { qx(pointer.tx * 16); qy(pointer.ty * 9); }
        return;
      }
      var r = picks.getBoundingClientRect();
      pointer.tcx = (e.clientX - r.left) / r.width;
      pointer.tcy = (e.clientY - r.top) / r.height;
      if (!pointer.inside) { pointer.inside = true; picks.classList.add("torch"); }
      wake();
    }, { passive: true });
    hero.addEventListener("mouseleave", function () {
      pointer.inside = false; pointer.tx = 0; pointer.ty = 0;
      picks.classList.remove("torch");
      wake();
    });

    state.forEach(function (s) {
      s.b.addEventListener("mouseenter", function () { s.on = 1; wake(); });
      s.b.addEventListener("mouseleave", function () { s.on = s.b.matches(":focus-visible") ? 1 : 0; wake(); });
      s.b.addEventListener("focus", function () { if (s.b.matches(":focus-visible")) { s.on = 1; wake(); } });
      s.b.addEventListener("blur", function () { s.on = s.b.matches(":hover") ? 1 : 0; wake(); });
    });
    wake();
  }

  if (G) {
    gsap.from(scents.map(function (b) { return b.querySelector(".pick-photo"); }), {
      opacity: .15, duration: 1.8, stagger: .1, ease: "power2.out", clearProps: "opacity"
    });
    scents.forEach(function (b, i) {
      gsap.set(b, { "--power": 0 });
      gsap.to(b, {
        delay: .35 + i * .16 + Math.random() * .1,
        keyframes: [
          { "--power": .9, duration: .06 }, { "--power": .15, duration: .09 },
          { "--power": .75, duration: .05 }, { "--power": .3, duration: .14 },
          { "--power": 1, duration: .6, ease: "power2.out" }
        ]
      });
    });
  }


  const frame = document.createElement('div');
  frame.className = 'gallery-camera';
  picks.before(frame);
  frame.append(picks);
  let travel, home;
  function moveCamera(target, duration) {
    const from = getComputedStyle(picks).transform;
    travel?.cancel();
    picks.style.transform = target;
    const to = getComputedStyle(picks).transform;
    if (!reduce && duration) {
      // Interpolate the camera position in wall coordinates. A constant
      // ratio between successive scales gives a steady optical approach.
      const a=new DOMMatrix(from==='none'?undefined:from);
      const b=new DOMMatrix(to==='none'?undefined:to);
      const frames=Array.from({length:41},(_,i)=>{
        if(i===0)return {transform:from};
        if(i===40)return {transform:to};
        const t=i/40, z=a.a*Math.pow(b.a/a.a,t);
        const pan=t+(b.a-a.a)/(a.a+b.a)*.8*t*(1-t);
        const axis=k=>z*((1-pan)*a[k]/a.a+pan*b[k]/b.a);
        return {transform:'translate3d('+axis('e')+'px,'+axis('f')+'px,0) scale('+z+')'};
      });
      travel=picks.animate(frames,{duration,easing:'cubic-bezier(.32,.04,.21,1)'});

    }
  }
  function frameBottle(duration) {
    frame.dataset.wallScent = active.dataset.scent;
    scents.forEach(button => button.classList.toggle('in-focus', button === active));
    if (matchMedia('(max-width:860px)').matches) {
      moveCamera(home, 0);
      return;
    }
    const w=picks.offsetWidth, h=picks.offsetHeight;
    const scale=1.99;
    const cx=active.offsetLeft+active.offsetWidth*parseFloat(getComputedStyle(active).getPropertyValue('--centre'))/100;
    const cy=active.offsetTop+active.offsetHeight*.425;
    const x=(w/2-cx)*scale, y=(h/2-cy)*scale;
    moveCamera('translate3d('+x+'px,'+y+'px,0) scale('+scale+')',duration);
  }
  function openScent(pick) {
    if(isOpen)return;
    home=picks.style.transform;
    isOpen=true;
    showScent(pick);
    picks.inert=true;
    picks.classList.remove('torch');
    hero.classList.add('is-open');
    showcase.hidden=false;
    frameBottle(1040);
    back.focus({preventScroll:true});
  }
  function closeScent(immediate) {
    if(!isOpen)return;
    hardReset();
    picks.inert=false;
    moveCamera(home,immediate?0:980);
    active.focus({preventScroll:true});
    wake();
  }
  function stepScent(direction) {
    if(!isOpen)return;
    showScent(scents[(scents.indexOf(active)+direction+scents.length)%scents.length]);
    frameBottle(920);
    if(!reduce) $('.showcase-copy').animate([{opacity:0},{opacity:0,offset:.4},{opacity:1}],750);
  }
  window.addEventListener('resize',()=>{if(isOpen)frameBottle(0)});

  picks.addEventListener("click", function (event) {
    var pick = event.target.closest("button");
    if (pick) openScent(pick);
  });

  back.addEventListener("click", function(e) {
    e.preventDefault();
    closeScent();
  });

  showcase.addEventListener("click", function (event) {
    if (event.target === showcase) closeScent();
  });
  $(".showcase-prev").addEventListener("click", function () { stepScent(-1); });
  $(".showcase-next").addEventListener("click", function () { stepScent(1); });
  showcase.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeScent();
    else if (event.key === "ArrowLeft") stepScent(-1);
    else if (event.key === "ArrowRight") stepScent(1);
  });

  var link = $(".showcase-link");
  link.addEventListener("click", function (event) {
    if (!window.AllSearch || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    var query = brand.textContent + " " + (active.dataset.catalogName || active.querySelector(".pick-name").textContent);
    closeScent(true);
    window.AllSearch(query);
  });

  function go(sel) { var el = $(sel); if (el) el.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); }
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) { if (!e.defaultPrevented && $(a.getAttribute("href"))) { e.preventDefault(); go(a.getAttribute("href")); } });
  });

  if (!window.gsap || !window.ScrollTrigger || reduce) return;
  gsap.registerPlugin(ScrollTrigger);
  document.documentElement.classList.add("gsap-on");

  function splitWords(el) {
    var esc = function (w) { return w.replace(/&/g, "&amp;").replace(/</g, "&lt;"); };
    el.innerHTML = el.textContent.trim().split(/\s+/).map(function (w) { return '<span class="w"><span>' + esc(w) + "</span></span>"; }).join(" ");
    return el.querySelectorAll(".w > span");
  }

  var mq = gsap.to(".mq-track", { xPercent: -50, duration: 40, ease: "none", repeat: -1 });
  ScrollTrigger.create({
    onUpdate: function (self) {
      var v = Math.min(Math.abs(self.getVelocity()) / 300, 6);
      gsap.to(mq, { timeScale: 1 + v, duration: .2, overwrite: true });
      gsap.to(mq, { timeScale: 1, duration: 1.2, delay: .2 });
    },
  });

  $$(".split").forEach(function (h) {
    gsap.from(splitWords(h), { yPercent: 110, duration: .9, stagger: .06, ease: "power3.out", scrollTrigger: { trigger: h, start: "top 85%" } });
  });
  gsap.from(".fmt", { y: 60, opacity: 0, stagger: .15, duration: .9, ease: "power3.out", scrollTrigger: { trigger: ".fmt-grid", start: "top 80%" } });
  gsap.from(".steps li", { y: 50, opacity: 0, stagger: .12, duration: .8, scrollTrigger: { trigger: ".steps", start: "top 80%" } });
  gsap.from(".contacts dl > div, .contacts .btns", { x: -30, opacity: 0, stagger: .1, duration: .7, scrollTrigger: { trigger: ".contacts", start: "top 70%" } });
  gsap.from(".map", { clipPath: "inset(0 0 100% 0 round 18px)", duration: 1.2, ease: "power3.inOut", scrollTrigger: { trigger: ".map", start: "top 80%" } });

  $$(".why b").forEach(function (b) {
    ScrollTrigger.create({
      trigger: b, start: "top 85%", once: true,
      onEnter: function () {
        if (!b.dataset.count) return;
        var o = { n: 0 };
        gsap.to(o, { n: +b.dataset.count, duration: 1.6, ease: "power2.out", onUpdate: function () { b.textContent = Math.round(o.n).toLocaleString("ru-RU") + (b.dataset.suffix || ""); } });
      },
    });
  });

  var layers = $$(".layer");
  gsap.set(".liq", { scaleY: 0, transformOrigin: "50% 100%" });
  var wide = matchMedia("(min-width: 861px)").matches;
  var pyr = gsap.timeline({
    scrollTrigger: { trigger: ".pyramid", start: wide ? "top top" : "top 70%", end: wide ? "+=1600" : "bottom 60%", scrub: .8, pin: wide ? ".pyr-in" : false,
      onUpdate: function (st) {
        var n = Math.min(3, Math.floor(st.progress * 3.3));
        layers.forEach(function (l) { l.classList.toggle("on", 4 - +l.dataset.l <= n); });
      } },
  });
  pyr.to(".l3", { scaleY: 1, ease: "none" }).to(".l2", { scaleY: 1, ease: "none" }).to(".l1", { scaleY: 1, ease: "none" })
    .to(".cap", { y: -10, ease: "power1.inOut" }, "-=.4");
  gsap.to(".bubbles circle", { y: -200, opacity: 0, duration: 3, stagger: { each: .5, repeat: -1 }, ease: "power1.in" });
  if (!lite) gsap.to(".bottle-glow", { scale: 1.15, opacity: .7, duration: 2.5, yoyo: true, repeat: -1, ease: "sine.inOut" });

  var qt = $(".q-text");
  if (qt) {
    qt.innerHTML = qt.textContent.trim().split(/\s+/).map(function (w) { return '<span class="qw">' + w.replace(/</g, "&lt;") + "</span>"; }).join(" ");
    var qws = qt.querySelectorAll(".qw");
    ScrollTrigger.create({
      trigger: ".quote", start: "top 75%", end: "bottom 45%", scrub: true,
      onUpdate: function (st) {
        var n = Math.round(st.progress * qws.length);
        qws.forEach(function (w, i) { w.classList.toggle("lit", i < n); w.classList.toggle("gold", i < n && i >= qws.length - 3); });
      },
    });
  }

  if (fine) {
    var grid = $(".all-grid"), tilted = null;
    grid.addEventListener("mousemove", function (e) {
      var card = e.target.closest(".card");
      if (tilted && tilted !== card) gsap.to(tilted, { rotateX: 0, rotateY: 0, duration: .5 });
      tilted = card;
      if (!card) return;
      var r = card.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      gsap.to(card, { rotateY: (px - .5) * 10, rotateX: (.5 - py) * 8, transformPerspective: 900, duration: .4 });
      card.style.setProperty("--mx", px * 100 + "%");
      card.style.setProperty("--my", py * 100 + "%");
    });
    grid.addEventListener("mouseleave", function () { if (tilted) gsap.to(tilted, { rotateX: 0, rotateY: 0, duration: .5 }); tilted = null; });
  }

  if (fine) $$(".magnetic").forEach(function (b) {
    b.addEventListener("mousemove", function (e) {
      var r = b.getBoundingClientRect();
      gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * .25, y: (e.clientY - r.top - r.height / 2) * .35, duration: .3 });
    });
    b.addEventListener("mouseleave", function () { gsap.to(b, { x: 0, y: 0, duration: .5, ease: "elastic.out(1, .4)" }); });
  });

  var cv = $(".fx"), ctx = cv.getContext("2d"), dpr = lite ? 1 : Math.min(devicePixelRatio || 1, 2), W, H, dirty = true;
  function size() { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  size(); addEventListener("resize", size);
  var parts = [], rnd = function (a, b) { return a + Math.random() * (b - a); };
  function puff(x, y, kind, vx, vy) { parts.push({ x: x, y: y, vx: vx, vy: vy, life: 0, max: kind ? rnd(35, 60) : rnd(40, 70), r: kind ? rnd(1, 2.6) : rnd(6, 12), kind: kind }); }

  if (fine) addEventListener("mousemove", function (e) { if (Math.random() < .5) puff(e.clientX, e.clientY, 0, rnd(-.3, .3), rnd(-.8, -.2)); }, { passive: true });
  document.addEventListener("fx:spray", function (e) {
    var r = e.detail.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    for (var k = 0; k < 46; k++) { var a = rnd(-2.6, -0.5), v = rnd(2, 7); puff(x, y, 1, Math.cos(a) * v, Math.sin(a) * v); }
    for (var m = 0; m < 6; m++) puff(x + rnd(-20, 20), y - rnd(0, 20), 0, rnd(-1, 1), rnd(-1.5, -.4));
  });

  (function loop(t) {
    requestAnimationFrame(loop);
    if (document.hidden) return;
    if (!parts.length) { if (dirty) { ctx.clearRect(0, 0, W, H); dirty = false; } return; }
    dirty = true;
    ctx.clearRect(0, 0, W, H);
    for (var j = parts.length - 1; j >= 0; j--) {
      var p = parts[j];
      p.life++; p.x += p.vx; p.y += p.vy;
      if (p.kind) { p.vx *= .95; p.vy = p.vy * .95 + .05; } else { p.r += .35; p.vx *= .98; }
      var k2 = 1 - p.life / p.max;
      if (k2 <= 0) { parts.splice(j, 1); continue; }
      if (p.kind) { ctx.globalAlpha = k2; ctx.fillStyle = "#f3d9a4"; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.28); ctx.fill(); }
      else {
        var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        g.addColorStop(0, "rgba(230,191,120," + (.16 * k2) + ")"); g.addColorStop(1, "rgba(230,191,120,0)");
        ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.28); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  })(0);

  var rt;
  new ResizeObserver(function () { clearTimeout(rt); rt = setTimeout(function () { ScrollTrigger.refresh(); }, 300); }).observe(document.body);
})();
