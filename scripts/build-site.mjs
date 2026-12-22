import { online, keyboard } from '../content/online.mjs';
import { chapters } from '../content/chapters.mjs';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { copy, creator, creatorLinkedIn, stores, social, performances, reviews } from '../content/site.mjs';

const root = resolve(import.meta.dirname, '..');
const songs = JSON.parse(readFileSync(resolve(root, 'content/songbook.json'), 'utf8'));
const legal = JSON.parse(readFileSync(resolve(root, 'content/legal.json'), 'utf8'));
const websitePrivacy = JSON.parse(readFileSync(resolve(root, 'content/website-privacy.json'), 'utf8'));
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arrow = '<span aria-hidden="true">↗</span>';
const play = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 11 7-11 7Z"/></svg>';
const heroVideo = performances[0].id;
const campaigns = {instagram:'Instagram', facebook:'Facebook', youtube:'YouTube', tiktok:'TikTok'};
const heading = lines => `${esc(lines[0])}<br><em>${esc(lines[1])}</em>`;
const image = (file, alt, width = 1600, height = 900, extra = '') => {
  const poster = performances.find(video => video.image === file);
  if (poster) { width = poster.width; height = poster.height; }
  const responsive = /^(phone|tablet)-/.test(file)
    ? `srcset="/assets/images/${file.replace('.jpg','-800.jpg')} 800w, /assets/images/${file} ${width}w" sizes="(max-width: 850px) calc(100vw - 48px), 52vw"`
    : '';
  return `<img src="/assets/images/${file}" ${responsive} alt="${esc(alt)}" width="${width}" height="${height}" ${extra}>`;
};

function storeLinks(c, source) {
  const socialName = campaigns[source];
  const campaign = `arenetto_web_${c.lang}`;
  const token = socialName ? `Arenetto ${socialName}` : campaign;
  const ios = `${stores.ios}?pt=129182357&ct=${encodeURIComponent(token)}&mt=8`;
  const android = new URL(stores.android);
  const tags = new URLSearchParams({
    utm_source: socialName ? source : 'arenetto.app',
    utm_medium: socialName ? 'social' : 'referral',
    utm_campaign: socialName ? 'arenetto_download' : campaign,
  });
  for (const [key, value] of tags) android.searchParams.set(key, value);
  android.searchParams.set('referrer', tags.toString());
  return {ios, android: android.href};
}

function badges(c, source) {
  const links = storeLinks(c, source);
  // Social routes keep their own campaign links. A generic QR would lose that source.
  const prompt = c.lang === 'es' ? 'Escanea con tu celular' : 'Scan with your phone';
  const qr = source && source !== 'download' ? '' :
    `<img class="download-qr" src="/assets/images/download-${c.lang}.png" width="148" height="148" loading="lazy" alt="${c.lang === 'es' ? 'Código QR para descargar Arenetto' : 'QR code to download Arenetto'}"><span class="scan-label">${prompt}</span>`;
  return `<div class="store-badges${qr ? ' with-qr' : ''}"><a data-store="ios" href="${esc(links.ios)}" aria-label="${esc(c.iosLabel)}">${image('app-store-badge.svg', c.iosLabel, 120, 40)}</a><a data-store="android" href="${esc(links.android)}" aria-label="${esc(c.androidLabel)}">${image(c.lang === 'es' ? 'google-play-badge-es.png' : 'google-play-badge.png', c.androidLabel, 646, 250)}</a>${qr}</div>`;
}

function pageSchema(c, title, description, path, isAbout) {
  const origin = 'https://arenetto.app';
  const organization = { '@id': origin + '/#organization' };
  const website = { '@id': origin + '/#website' };
  const application = { '@id': origin + '/#arenetto-app' };
  const person = { '@id': origin + '/#tomas-arenas' };
  const storeUrls = [stores.ios, stores.android];
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', ...organization, name: 'Arenetto', url: origin + '/',
        logo: origin + '/assets/images/app-icon.png', sameAs: social.map(s => s.url) },
      { '@type': 'WebSite', ...website, name: 'Arenetto', url: origin + '/',
        inLanguage: ['en', 'es'], publisher: organization },
      { '@type': isAbout ? 'AboutPage' : 'WebPage', '@id': origin + path + '#webpage', url: origin + path,
        name: title, description, inLanguage: c.lang,
        isPartOf: website, mainEntity: isAbout ? person : application },
      { '@type': 'Person', ...person, name: creator, url: origin + '/about/', sameAs: [creatorLinkedIn] },
      { '@type': 'SoftwareApplication', ...application, name: 'Arenetto',
        applicationCategory: 'MultimediaApplication', operatingSystem: 'iOS, iPadOS, Android, macOS',
        url: origin + '/', sameAs: storeUrls, downloadUrl: storeUrls,
        image: origin + '/assets/images/phone-norteno.jpg', isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' }, publisher: organization, creator: person },
    ],
  };
  if (path === c.path) {
    const app = schema['@graph'].find(node => node['@type'] === 'SoftwareApplication');
    app.description = c.description;
    app.featureList = c.practice.steps.map(step => step.text);
  }
  if (path === online[c.lang].path) {
    const demo = { '@id': origin + path + '#instrument' };
    const page = schema['@graph'].find(node => node['@type'] === 'WebPage');
    page.mainEntity = demo;
    page.mentions = application;
    schema['@graph'].push({
      '@type': 'WebApplication', ...demo, url: origin + path, name: online[c.lang].heading,
      description, inLanguage: c.lang, isAccessibleForFree: true, browserRequirements: 'JavaScript, Web Audio',
      applicationCategory: 'MultimediaApplication', publisher: organization,
    });
  }
  return schema;
}

const guides = {...chapters, online};
const chapterPaths = new Map();
for (const [name, versions] of Object.entries(guides)) {
  for (const chapter of Object.values(versions)) chapterPaths.set(chapter.path, {name, versions});
}

function head(c, title = c.title, description = c.description, path = c.path, noindex = false) {
  const chapter = chapterPaths.get(path);
  const preview = chapter?.name === 'vallenato' ? 'vallenato' : 'norteno';
  const counterpart = chapter ? alternatePath(c, chapter.name) : c.lang === 'es' ? path.replace(/^\/es\//, '/') : `/es${path}`;
  const isAbout = path === `${c.path}about/`;
  const schema = path === c.path || isAbout || chapter ? pageSchema(c, title, description, path, isAbout) : null;
  return `<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#111311"><title>${esc(title)}</title><meta name="description" content="${esc(description)}">${isAbout ? '' : '<meta name="apple-itunes-app" content="app-id=6791795300">'}${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="https://arenetto.app${path}"><link rel="alternate" hreflang="${c.lang}" href="https://arenetto.app${path}"><link rel="alternate" hreflang="${c.lang==='es'?'en':'es'}" href="https://arenetto.app${counterpart}"><link rel="alternate" hreflang="x-default" href="https://arenetto.app${chapter?.versions.en.path ?? path.replace(/^\/es\//,'/')}">`}${chapter ? `<meta property="og:locale" content="${c.lang === 'es' ? (chapter.name === 'vallenato' ? 'es_CO' : 'es_MX') : 'en_US'}">` : ''}<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="https://arenetto.app${path}"><meta property="og:image" content="https://arenetto.app/assets/images/phone-${preview}.jpg"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="https://arenetto.app/assets/images/phone-${preview}.jpg"><link rel="icon" href="/assets/images/app-icon.png"><link rel="preload" href="/assets/fonts/cormorant-regular.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/assets/arenetto.css">${schema ? `<script type="application/ld+json">${JSON.stringify(schema)}</script>`:''}`;
}

const alternatePath = (c, page) => guides[page]?.[c.lang === 'es' ? 'en' : 'es'].path ?? (page ? `${c.other}${page}/` : c.other);

function header(c, home = true, page = '') {
  const other = alternatePath(c, page);
  const download = page === 'about' ? '' : `<a class="button button-small" href="${home || guides[page] ? '' : c.path}#download">${esc(c.download)} ${arrow}</a>`;
  return `<a class="skip-link" href="#main-content">${esc(c.skip)}</a><header class="site-header"><div class="container header-inner"><a class="wordmark" href="${c.path}" aria-label="Arenetto"><span class="brand-symbol" aria-hidden="true">✣</span> ARENETTO</a><nav class="main-nav" aria-label="${esc(c.navLabel)}"><a href="${home?'':c.path}#instrument">${esc(c.nav[0])}</a><a href="${home?'':c.path}#practice">${esc(c.practice.link)}</a><a href="${home?'':c.path}#sessions">${esc(c.nav[1])}</a><a href="${home?'':c.path}#questions">${esc(c.nav[2])}</a></nav><div class="header-actions"><a class="language-link" href="${other}" lang="${c.lang === 'es' ? 'en' : 'es'}">${esc(c.otherLabel)}</a>${download}</div></div></header>`;
}

function footer(c, page = '') {
  const isAbout = page === 'about';
  return `<footer class="site-footer"><div class="container footer-top"><div><a class="wordmark" href="${c.path}">ARENETTO</a>${isAbout ? '' : `<p>${esc(c.footerDescription)}</p>`}</div><nav aria-label="${esc(c.footerNav)}">${['privacy','terms','support'].map((p,i)=>`<a href="${c.path}${p}/">${esc(c.footerLinks[i])}</a>`).join('')}<a class="footer-about" href="${c.path}about/"${isAbout ? ' aria-current="page"' : ''}>${esc(c.about.heading)}</a><a href="mailto:support@arenetto.app">Contact${c.lang === 'es' ? 'o':''}</a></nav></div><div class="container footer-bottom"><small>© 2026 Arenetto</small><div>${social.map(s=>`<a href="${s.url}" target="_blank" rel="noopener noreferrer">${s.name} ${arrow}</a>`).join('')}<a href="${alternatePath(c, page)}" lang="${c.lang==='es'?'en':'es'}">${esc(c.otherLabel)}</a></div></div></footer>`;
}

function family(c, name) {
  const f = c[name], active = name === 'norteno', id = name === 'norteno' ? 'k02WsCjudA4' : 'i9teGjhY3Ak';
  return `<section class="family-panel" id="family-${name}" aria-labelledby="heading-${name}"><div class="family-visual"><figure>${image(`phone-${name}.jpg`, f.alt,1600,900,'loading="lazy"')}<figcaption>${esc(f.caption)}</figcaption></figure></div><div class="family-copy"><span class="section-number">${active?'01':'02'} / ${esc(f.title)}</span><h3 id="heading-${name}">${esc(f.title)}</h3><p>${esc(f.text)}</p><ul class="feature-list">${f.features.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><a class="text-button" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener noreferrer" data-video="${id}" data-video-title="${esc(f.demo)}">${play} ${esc(f.demo)}</a>${chapters[name] ? `<a class="chapter-link" href="${chapters[name][c.lang].path}">${esc(chapters[name][c.lang].link)} <span aria-hidden="true">→</span></a>` : ''}</div></section>`;
}

function review(c, r) {
  const translated = c.lang !== r.language;
  const quote = translated ? r.translation : r.quote;
  const country = r.country === 'MX' ? ` · ${c.lang === 'es' ? 'México' : 'Mexico'}` : '';
  return `<figure class="review" data-review-id="${esc(r.id)}" data-review-store="${esc(r.store)}"><span class="stars" role="img" aria-label="${r.rating} / 5">${'★'.repeat(r.rating)}</span><blockquote lang="${c.lang}">“${esc(quote)}”</blockquote>${translated ? `<p class="review-translation">${esc(c.translated)}</p><p class="review-original" lang="${esc(r.language)}"><span lang="${c.lang}">${esc(c.original)}</span>“${esc(r.quote)}”</p>` : ''}<figcaption><strong>${esc(r.author)}</strong><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(c.reviewSource)} — ${esc(r.author)} (${esc(r.store)})">${esc(r.store)}${country} ${arrow}</a></figcaption></figure>`;
}

const notes = {A:'La', B:'Si', C:'Do', D:'Re', E:'Mi', F:'Fa', G:'Sol'};

function songGuide(c) {
  const es = c.lang === 'es';
  const groups = Object.groupBy(songs, song => song.family + '/' + song.tuning);
  const columns = Object.values(groups).map(group => {
    const {family, tuning} = group[0];
    const name = c[family].title;
    const label = es ? tuning.replace(/[A-G]/g, n => notes[n]) : tuning;
    const rows = group.map(song => `<li><span>${esc(song.title)}</span><span>${song.buttons} ${es ? 'botones' : 'buttons'}</span></li>`).join('');
    const chapter = chapters[family][c.lang];
    const lesson = group.some(song => song.title === chapter.song)
      ? `<a href="${chapter.path}#song">${es ? 'Cómo practicar' : 'How to practice'} ${esc(chapter.song)} <span aria-hidden="true">→</span></a>` : '';
    return `<div><h4>${esc(name)} · ${esc(label)}</h4><ul>${rows}</ul>${lesson}</div>`;
  });
  return `<section id="songbook" aria-labelledby="songbook-title"><h3 id="songbook-title">${es ? '¿Qué canciones puedo practicar en Arenetto?' : 'Which songs can I practice in Arenetto?'}</h3>
    <p>${es ? 'El cancionero incluye pasajes de canciones. Busca tu afinación y consulta cuántos botones usa cada pasaje.' : 'The songbook includes short passages. Find your tuning below and check how many buttons each passage uses.'}</p>
    <div class="song-groups">${columns.join('')}</div></section>`;
}

function homepage(c) {
  return `${header(c)}<main id="main-content">
  <section class="hero"><div class="container hero-grid"><div class="hero-copy"><p class="eyebrow"><span class="live-dot" aria-hidden="true"></span>${esc(c.eyebrow)}</p><h1>${heading(c.hero)}</h1><p class="hero-intro">${esc(c.intro)}</p>${badges(c)}<p class="hero-trust">${esc(c.free)}</p><p class="mac-download"><a href="${esc(storeLinks(c).ios)}">${esc(c.mac)} ↗</a> ${esc(c.macInput)}</p><div class="hero-links"><a class="text-button" href="${online[c.lang].path}">${esc(online[c.lang].link)} →</a><a class="text-button hero-demo" href="https://www.youtube.com/watch?v=${heroVideo}" target="_blank" rel="noopener noreferrer" data-video="${heroVideo}" data-video-title="${esc(c.hear)}">${play} ${esc(c.hear)} <span aria-hidden="true">→</span></a></div></div><figure class="hero-instrument"><div class="instrument-frame">${image('phone-norteno.jpg',c.heroAlt,1600,900,'fetchpriority="high"')}</div><figcaption><span class="caption-line"></span>${esc(c.heroCaption)}</figcaption><span class="hero-script" aria-hidden="true">Arenetto</span></figure></div><div class="container hero-facts">${[0,2,4].map(i=>`<div><strong>${esc(c.proof[i])}</strong><span>${esc(c.proof[i+1])}</span></div>`).join('')}<span class="landscape-mark" aria-hidden="true">✣</span></div></section>
  <section class="instrument-section section" id="instrument"><div class="container"><div class="section-heading"><div><p class="eyebrow">${esc(c.instrumentEye)}</p><h2>${heading(c.instrumentTitle)}</h2></div><p>${esc(c.instrumentIntro)}</p></div><div class="family-tabs" role="group" aria-label="${esc(c.familyLabel)}" hidden><button id="tab-norteno" class="family-tab" aria-pressed="true" aria-controls="family-norteno" data-family="norteno">Norteño</button><button id="tab-vallenato" class="family-tab" aria-pressed="false" aria-controls="family-vallenato" data-family="vallenato">Vallenato</button></div>${family(c,'norteno')}${family(c,'vallenato')}</div></section>
  <section class="playing-section section"><div class="container"><div class="section-heading"><div><p class="eyebrow">${esc(c.playingEye)}</p><h2>${heading(c.playingTitle)}</h2></div></div><div class="playing-grid">${c.playing.map((p,i)=>`<article><span class="step-number">0${i+1}</span><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p></article>`).join('')}</div></div></section>
  <section class="tablet-section section"><div class="container tablet-grid"><div class="tablet-copy"><p class="eyebrow">${esc(c.tabletEye)}</p><h2>${heading(c.tabletTitle)}</h2><p>${esc(c.tabletText)}</p><ul class="feature-list"><li>${esc(c.labels)}</li><li>${esc(c.layouts)}</li><li>${esc(c.tabletPresets)}</li></ul></div><figure class="tablet-visual">${image('tablet-norteno.jpg',c.tabletAlt,1400,965,'loading="lazy"')}<figcaption>${esc(c.tabletCaption)}</figcaption></figure></div></section>
  <section class="playing-section section" id="practice" aria-labelledby="practice-title"><div class="container">
    <div class="section-heading"><h2 id="practice-title">${esc(c.practice.title)}</h2><p>${esc(c.practice.intro)}</p></div>
    <div class="playing-grid practice-grid">${c.practice.steps.map(step => `<article><h3>${esc(step.title)}</h3><p>${esc(step.text)}</p></article>`).join('')}</div>
    ${songGuide(c)}
  </div></section>
  <section class="sessions-section section" id="sessions"><div class="container"><div class="section-heading"><div><p class="eyebrow">${esc(c.sessionsEye)}</p><h2>${heading(c.sessionsTitle)}</h2></div><p>${esc(c.sessionsText)}</p></div><div class="sessions-grid">${performances.map((v,i)=>`<article class="session-card"><a class="session-poster" href="https://www.youtube.com/shorts/${v.id}" target="_blank" rel="noopener noreferrer" data-video="${v.id}" data-video-title="${esc(v.title)}" aria-label="${esc(c.playVideo)} ${esc(v.title)}">${image(v.image, `${v.title} — ${v.creator}`,600,1067,'loading="lazy"')}<span class="session-tag">${esc(v.genre)}</span><span class="play-circle">${play}</span><span class="session-index">0${i+1}</span></a><div class="session-caption"><div><h3>${esc(v.title)}</h3><p>${esc(v.creator)}</p></div><a href="https://www.youtube.com/shorts/${v.id}" target="_blank" rel="noopener noreferrer" aria-label="${esc(c.youtube)}: ${esc(v.title)}">${arrow}</a></div></article>`).join('')}</div><div class="social-row"><p>${esc(c.socialInvite)}</p><div aria-label="${esc(c.socialHeading)}">${social.map(s=>`<a href="${s.url}" target="_blank" rel="noopener noreferrer">${s.name} ${arrow}</a>`).join('')}</div></div></div></section>
  <section class="reviews-section section" id="reviews"><div class="container"><div class="section-heading"><div><p class="eyebrow">${esc(c.reviewEye)}</p><h2>${heading(c.reviewTitle)}</h2></div><p>${esc(c.reviewText)}</p></div><div class="reviews-grid">${reviews.map(r=>review(c,r)).join('')}</div><p class="review-disclaimer">${esc(c.reviewDisclaimer)}</p></div></section>
  <section class="privacy-section"><div class="container"><h2>${esc(c.privacyTitle)}</h2><div class="privacy-grid">${c.privacyItems.map((p,i)=>`<div><span class="privacy-icon" aria-hidden="true">${['◌','↗','⌁'][i]}</span><h3>${esc(p[0])}</h3><p>${esc(p[1])}</p></div>`).join('')}</div></div></section>
  <section class="faq-section section" id="questions"><div class="container faq-grid"><div><p class="eyebrow">${esc(c.faqEye)}</p><h2>${esc(c.faqTitle)}</h2><p class="faq-help">${esc(c.help)}<br><a href="${c.path}support/">${esc(c.contact)} ${arrow}</a></p></div><div class="faq-list">${c.faq.map(([q,a])=>`<details><summary>${esc(q)}<span aria-hidden="true">+</span></summary><p>${esc(a)}</p></details>`).join('')}</div></div></section>
  ${downloadSection(c)}
  </main>${footer(c)}${videoPlayer(c)}`;
}

function aboutPage(c) {
  return `${header(c, false, 'about')}<main class="about-page container" id="main-content" tabindex="-1">
    <article class="about-profile" aria-labelledby="about-title">
      <h1 id="about-title">${esc(c.about.heading)}</h1>
      ${c.about.paragraphs.map((paragraph, i) => `<p>${i === 0 ? esc(paragraph).replace(esc(creator), `<a class="about-name" href="${esc(creatorLinkedIn)}">${esc(creator)}</a>`) : esc(paragraph)}</p>`).join('\n      ')}
      <p class="about-signature">— <a href="${esc(creatorLinkedIn)}">${esc(creator)}</a></p>
      <a class="about-contact" href="mailto:support@arenetto.app">${c.lang === 'es' ? 'Contacto' : 'Contact'}</a>
    </article>
  </main>${footer(c, 'about')}`;
}

function policy(c, page) {
  let body = legal[c.lang][page].replaceAll('href="../', `href="${c.path}`);
  const notice = websitePrivacy[c.lang];
  // The app's privacy promises remain intact. The website statement/date must
  // accurately disclose the newly introduced, opt-in external player.
  if (page === 'privacy') body = body.replace(notice.previousDate,notice.date).replace(notice.previousStatement,notice.statement);
  const external = page === 'privacy' ? `<section class="content-section"><h2>${esc(notice.heading)}</h2><p>${esc(notice.disclosure)} <a href="https://policies.google.com/privacy">YouTube / Google</a>.</p></section>` : '';
  return `${header(c,false,page)}<main class="content-page container" id="main-content">${body}${external}</main>${footer(c)}`;
}

function downloadPage(c, source = 'download') {
  return `${header(c,false,'download')}<main class="standalone-download container" id="main-content"><p class="eyebrow">ARENETTO / ${source.toUpperCase()}</p><h1>${esc(c.downloadTitle)}</h1><p>${esc(c.downloadText)}</p>${badges(c, source)}<p data-android-status role="status" aria-live="polite">${esc(c.androidStatus)}</p><p data-embedded-browser-note hidden>${esc(c.downloadEmbedded)}</p><p>${esc(c.free)}</p><a class="text-link" href="${c.path}">${esc(c.home)} ${arrow}</a></main>${footer(c)}<script src="${source==='download'?(c.lang==='es'?'../../':'../'):'../'}assets/download.js" defer></script>`;
}

let documentCount = 0;
function save(path, c, body, options = {}) {
  documentCount++;
  const {title, description, noindex, downloadSource} = options;
  let attrs = `lang="${c.lang}"`;
  if (downloadSource) {
    const links = storeLinks(c, downloadSource);
    attrs += ` data-download-source="${downloadSource}" data-android-available="true" data-ios-url="${esc(links.ios)}" data-android-url="${esc(links.android)}" data-android-available-caption="${esc(c.androidLabel)}" data-android-available-status="${esc(c.androidStatus)}" data-android-aria-label="${esc(c.androidLabel)}"`;
  }
  const target = resolve(root,path==='404.html'?path:`${path.replace(/^\//,'')}index.html`);
  mkdirSync(resolve(target,'..'),{recursive:true});
  const canonicalPath = campaigns[downloadSource] ? '/download/' : path;
  const bodyAttrs = path === `${c.path}about/` ? ' class="about-layout"' : '';
  writeFileSync(target,`<!doctype html>\n<html ${attrs}>\n<head>${head(c,title,description,canonicalPath,noindex)}</head>\n<body${bodyAttrs}>${body}</body>\n</html>\n`);
}

for (const c of Object.values(copy)) {
  save(c.path,c,homepage(c));
  save(online[c.lang].path, c, onlinePage(c, online[c.lang]), online[c.lang]);
  for (const [name, versions] of Object.entries(chapters)) {
    const page = versions[c.lang];
    save(page.path, c, instrumentChapter(c, name, page), page);
  }
  save(`${c.path}about/`, c, aboutPage(c), {title: c.about.title, description: c.about.description});
  for (const page of ['privacy','terms','support']) save(`${c.path}${page}/`,c,policy(c,page),{title:`Arenetto — ${c.pageNames[page]}`,description:c.pageDescriptions[page]});
  save(`${c.path}download/`,c,downloadPage(c),{title:`Arenetto — ${c.download}`,description:c.pageDescriptions.download,downloadSource:'download'});
}
for (const source of ['instagram','facebook','youtube','tiktok']) save(`/${source}/`,copy.en,downloadPage(copy.en,source),{title:`Arenetto — ${source}`,description:copy.en.pageDescriptions.download,downloadSource:source});
save('404.html',copy.en,`${header(copy.en,false)}<main class="standalone-download container" id="main-content"><p class="eyebrow">404 / ARENETTO</p><h1>${esc(copy.en.notFound)}</h1><p>${esc(copy.en.notFoundText)}</p><a class="button" href="/">${esc(copy.en.home)} ${arrow}</a></main>${footer(copy.en)}`,{title:'Arenetto — Page not found',noindex:true});
console.log(`Built ${documentCount} static documents.`);

function downloadSection(c) {
  return `<section class="download-section section" id="download"><div class="container"><p class="eyebrow">${esc(c.closingEye)}</p><h2>${heading(c.closingTitle)}</h2><p>${esc(c.closingText)}</p>${badges(c)}<p class="hero-trust">${esc(c.free)}</p></div></section>`;
}
function videoPlayer(c) {
  return `<dialog class="video-dialog" aria-labelledby="video-title"><div class="dialog-header"><h2 id="video-title"></h2><button class="dialog-close" aria-label="${esc(c.dialogClose)}">×</button></div><div class="video-slot"></div><p class="video-notice">${esc(c.dialogNotice)}</p><a class="video-fallback" target="_blank" rel="noopener noreferrer">${esc(c.videoError)} ${arrow}</a></dialog><script src="/assets/arenetto.js" defer></script>`;
}

function instrumentChapter(c, name, page) {
  const es = c.lang === 'es';
  const family = c[name];
  const performance = performances.find(v => v.genre === family.title);
  const tunings = family.features[1].split(' · ');

  const paragraphs = (...lines) => lines.map(line => `<p>${esc(line)}</p>`).join('');
  const voices = `<dl>${page.rows.map(([term,body])=>`<div><dt>${esc(term)}</dt><dd>${esc(body)}</dd></div>`).join('')}</dl>`;
  const pulse = page.beats && `<div class="pulse"><ol>${page.beats.map((beat,i)=>
    `<li><small>0${i+1} · ${(es ? ['Cerrar','Abrir'] : ['Close','Open'])[i<2?0:1]}</small>${esc(beat)}</li>`
  ).join('')}</ol>${paragraphs(page.add)}</div>`;
  const detail = `<figure class="chapter-detail">${image(
    page.beats ? 'phone-bass.jpg' : 'phone-four-row.jpg',
    page.detailAlt, 1748, 804, 'loading="lazy"'
  )}<figcaption>${esc(page.detailCaption)}</figcaption></figure>`;
  const phrase = (label, text) => `<p class="eyebrow">${label}</p><h2>${esc(text)}</h2>`;
  return `${header(c,false,name)}<main id="main-content" class="chapter ${name}">
  <section class="container chapter-opening">
    <div><p class="eyebrow">Arenetto · ${es ? 'Acordeón de botones' : 'Button accordion'}</p>
      <h1>${heading(page.heading)}</h1><h2>${esc(page.question)}</h2><p>${esc(page.lead)}</p>
      <a class="text-button" href="#performance">${play} ${esc(performance.title)}</a></div>
    <figure>${image('phone-'+name+'.jpg',family.alt,1600,900,'fetchpriority="high"')}<figcaption>${esc(page.caption)}</figcaption></figure>
  </section>
  <section class="chapter-paper"><div class="container chapter-pair">
    <div>${phrase(es?'Primera escucha':'First listen',page.ear)}${paragraphs(page.start,page.listen)}${pulse ? '' : `<a class="try-online" href="${online[c.lang].path}">${esc(online[c.lang].link)} →</a>`}</div>
    ${pulse || voices}${pulse ? detail : ''}
  </div></section>
  <section class="container chapter-pair chapter-setup">
    <div>${phrase(es?'Afinación y fuelle':'Tuning and bellows',page.setup)}${paragraphs(page.layout)}${pulse ? voices : paragraphs(page.tuning)}</div>
    <div>${pulse ? paragraphs(page.tuning) : ''}<ul>${tunings.map(t=>`<li>${esc(t)} <span>${esc(t.replace(/[A-G]/g,n=>notes[n]))}</span></li>`).join('')}</ul>${paragraphs(page.drill)}</div>${pulse ? '' : detail}
  </section>
  <section id="performance" class="chapter-music"><div class="container chapter-pair">
    <a class="session-poster" href="https://www.youtube.com/watch?v=${performance.id}" target="_blank" rel="noopener noreferrer" data-video="${performance.id}" data-video-title="${esc(performance.title)}" aria-label="${esc(c.playVideo)} ${esc(performance.title)}">${image(performance.image,performance.title+' · '+performance.creator,600,1067,'loading="lazy"')}<span class="play-circle">${play}</span></a>
    <div>${phrase('Arenetto Accordion · '+family.title,performance.title)}${paragraphs(page.cue)}
      <h3 id="song">${es?'Practica':'Practice'} · ${esc(page.song)}</h3>${paragraphs(page.practice)}
      <a class="text-button" href="${c.path}#songbook">${es ? 'Ver canciones y afinaciones' : 'Browse songs and tunings'} <span aria-hidden="true">→</span></a></div>
  </div></section>
  ${downloadSection(c)}
  </main>${footer(c,name)}${videoPlayer(c)}`;
}

function onlinePage(c, page) {
  const controls = [page.push, page.pull].map((label, i) =>
    `<button type="button" data-direction="${i}" aria-pressed="${!i}">${esc(label)}</button>`).join('');
  const board = keyboard.map(row => `<div class="pearl-row">${row.map(([key,push,pull]) =>
    `<button type="button" data-key="${key}" data-pitches="${push},${pull}" aria-pressed="false"><strong></strong><kbd>${key}</kbd></button>`
  ).join('')}</div>`).join('');
  return `${header(c,false,'online')}<main id="main-content" class="online">
    <section class="container studio">
      <div class="studio-copy">
        <p class="eyebrow">Arenetto · ${esc(page.tuning)}</p>
        <h1>${esc(page.heading)}</h1>
        <p>${esc(page.intro)}</p>
        <a class="text-button" href="#exercise">${esc(page.exercise)} ↓</a>
      </div>
      <p id="audio-notice" role="status">${esc(page.unavailable)}</p>
      <div class="reed-box" hidden>
        <div class="bellows" role="group" aria-label="${esc(page.direction)}">${controls}</div>
        <div class="pearl-board">${board}</div>
        <div class="studio-options"><label><input type="checkbox" checked> ${esc(page.keys)}</label>
          <button type="button" id="silence">${esc(page.stop)}</button></div>
      </div>
    </section>
    <section class="studio-lesson" id="exercise"><div class="container">
      <div><h2>${esc(page.exercise)}</h2><p>${esc(page.first)}</p><p>${esc(page.second)}</p>
        <a href="${chapters.norteno[c.lang].path}">${esc(page.learn)} →</a></div>
      <div><h2>${esc(page.guide)}</h2><p>${esc(page.scope)}</p>
        <a href="${c.path}#songbook">${esc(c.practice.link)} →</a></div>
    </div></section>
    ${downloadSection(c)}
  </main>${footer(c,'online')}<script src="/assets/arenetto.js" defer></script><script src="/assets/online.js" defer></script>`;
}
