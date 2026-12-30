import { createLowlight } from 'lowlight'
import bash from 'highlight.js/lib/languages/bash'
import css from 'highlight.js/lib/languages/css'
import dart from 'highlight.js/lib/languages/dart'
import diff from 'highlight.js/lib/languages/diff'
import go from 'highlight.js/lib/languages/go'
import java from 'highlight.js/lib/languages/java'
import javascript from 'highlight.js/lib/languages/javascript'
import json from 'highlight.js/lib/languages/json'
import php from 'highlight.js/lib/languages/php'
import python from 'highlight.js/lib/languages/python'
import sql from 'highlight.js/lib/languages/sql'
import typescript from 'highlight.js/lib/languages/typescript'
import xml from 'highlight.js/lib/languages/xml'
import yaml from 'highlight.js/lib/languages/yaml'

/* Les couleurs du code. Charge a part, seulement quand un article montre du code. */
const lowlight = createLowlight({ bash, css, dart, diff, go, java, javascript, json, php, python, sql, typescript, xml, yaml })
lowlight.registerAlias({ xml: ['vue', 'astro'], bash: ['shell', 'console', 'terminal'] })

/* Des morceaux { cls, c } ou du texte ; null pour une langue inconnue : le code reste blanc. */
const pieces = (nodes) => nodes.map((n) => (n.type === 'text' ? n.value : { cls: n.properties.className ?? [], c: pieces(n.children) }))

export const highlight = (lang, text) => (lowlight.registered(lang) ? pieces(lowlight.highlight(lang, text).children) : null)
