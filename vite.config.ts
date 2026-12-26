import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { marketingEn, marketingEs } from './src/i18n/locales/marketing'
import { PLANS } from './src/config/plans'
import { LOOKS, LOOK_THEME, lookImage, pickLook } from './src/looks/pick'

/**
 * Writes the landing headline into index.html, in both languages, so phones
 * paint it before the JavaScript arrives. React then replaces it with the same
 * thing (pages/Landing/Hero.tsx). Every other address keeps the logo loader.
 */
function landingShell(): Plugin {
  const hero = (m: typeof marketingEs) => {
    const { h, p, note } = m.ld.hero
    return `<div class="mk ld" data-look="noche"><div class="ld-scene"><div class="ld-cam"><picture><source media="(max-width: 960px)" srcset="/noche/noche-sm.webp"><img src="/noche/noche.webp" alt="" data-on></picture></div></div><div class="ld-shell-top"></div><main><section id="top"><div class="mk-w"><div class="ld-hero"><h1 class="ld-rise">${h}</h1><p class="mk-lead ld-rise">${p}</p><div class="ld-hero__go ld-rise"><a href="/register" class="mk-btn">${m.mk.nav.start}</a><span class="mk-mut mk-s">${note.replace('{{n}}', String(PLANS.free.features.maxTradesPerMonth))}</span></div></div></div></section></main></div>`
  }
  const pick = `if(location.pathname==='/'&&!location.hash){let l;try{l=JSON.parse(localStorage.getItem('trace_settings')).state.language}catch{}document.getElementById('root').innerHTML=document.getElementById(l==='en'?'shell-en':'shell-es').innerHTML;document.documentElement.dataset.shell=''}`
  return {
    name: 'landing-shell',
    apply: 'build',
    transformIndexHtml: html => html.replace('<!--landing-shell-->', () => `<template id="shell-es">${hero(marketingEs)}</template><template id="shell-en">${hero(marketingEn)}</template><script>${pick}</script>`),
  }
}

/**
 * Runs before the first paint: puts the saved look on <html> (only inside the
 * app, only with a plan that has it) and starts downloading the right image.
 * It uses the app's own pickLook, so both always agree.
 */
function lookBoot(): Plugin {
  const paid = Object.values(PLANS).filter(p => p.features.looks).map(p => p.id)
  const app = '^/(dashboard|journal|trades|notebook|calendar|daily-flow|reports|progress|replay|simulator|prop-firms|gallery|brokers|settings)(/|$)'
  const js = `(function(){var d=document,l='noche',T=${JSON.stringify(LOOK_THEME)},I=${JSON.stringify(Object.fromEntries(LOOKS.map(l => [l, lookImage(l)])))};${pickLook.toString()}
try{if(new RegExp(${JSON.stringify(app)}).test(location.pathname)){var u=JSON.parse(localStorage.getItem('trace_auth')).state.user,s=JSON.parse(localStorage.getItem('trace-look')).state;if(${JSON.stringify(paid)}.indexOf(u.plan)>=0)l=pickLook(s.look,s.mode,new Date())}}catch(e){}
if(l!=='noche'){d.documentElement.dataset.look=l;d.documentElement.style.setProperty('--boot',T[l]);d.querySelector('meta[name=theme-color]').content=T[l]}
[[I[l].full,'(min-width: 961px)'],[I[l].small,'(max-width: 960px)']].forEach(function(x){var k=d.createElement('link');k.rel='preload';k.as='image';k.type='image/webp';k.media=x[1];k.fetchPriority='high';k.href=x[0];d.head.appendChild(k)})})()`
  return { name: 'look-boot', transformIndexHtml: html => html.replace('<!--look-boot-->', () => `<script>${js}</script>`) }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), lookBoot(), landingShell()],
})
