import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { marketingEn, marketingEs } from './src/i18n/locales/marketing'
import { PLANS } from './src/config/plans'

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

export default defineConfig({
  plugins: [react(), tailwindcss(), landingShell()],
})
