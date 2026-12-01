import { useEffect, useState, type ReactNode } from 'react'

interface RecipeImageProps {
  src: string
  className: string
  fallback?: ReactNode
}

/** Renders a recipe image, falling back gracefully when the source blocks hotlinking. */
export function RecipeImage({ src, className, fallback = null }: RecipeImageProps) {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [src])

  if (!src || failed) return <>{fallback}</>

  return (
    <img
      className={className}
      src={src}
      alt=""
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  )
}
