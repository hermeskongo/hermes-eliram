/* Une page qui n'a rien a montrer : une phrase, et ou aller. */
const Empty = ({ title, action }) => (
  <div className="flex min-h-[70vh] flex-col items-center justify-center gap-6 px-5 pt-24 text-center">
    <h1 className="text-balance text-3xl font-medium tracking-[-0.03em]">{title}</h1>
    {action}
  </div>
)
export default Empty
