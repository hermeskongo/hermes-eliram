import { motion, useReducedMotion } from 'framer-motion'

export const ease = [0.22, 1, 0.36, 1]

/* L'unique entree du site : le bloc monte de 20 px en apparaissant, une fois. */
export default function Reveal({ children, delay = 0, y = 20, amount = 0.2, className = '', as = 'div', ...props }) {
  const Tag = motion[as]
  const reduce = useReducedMotion()
  return (
    <Tag
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount }}
      transition={{ duration: 0.8, delay, ease }}
      className={className}
      {...props}
    >
      {children}
    </Tag>
  )
}
