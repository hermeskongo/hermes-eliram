// Avant le premier affichage : le theme choisi, sinon celui de l'appareil. (Copie de index.html.)
;(function () {
  var t
  try { t = localStorage.getItem('theme') } catch (e) {}
  if (t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches) {
    document.documentElement.classList.add('dark')
    document.querySelector('meta[name="theme-color"]').content = '#090b0f'
  }
})()
