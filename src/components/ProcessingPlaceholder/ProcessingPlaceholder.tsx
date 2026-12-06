import { Skeleton } from '@akli-dev/ui'
import type { FC } from 'react'
import styles from './ProcessingPlaceholder.module.css'

export interface ProcessingPlaceholderProps {
  aspectRatio?: string
  height?: string
  caption?: string
  /** Compact variant (step thumbnails). @default false */
  small?: boolean
  className?: string
}

const ProcessingPlaceholder: FC<ProcessingPlaceholderProps> = ({
  aspectRatio,
  height,
  caption = 'Processing image…',
  small = false,
  className = '',
}) => {
  const rootClassName = [styles.root, small ? styles.small : '', className]
    .filter(Boolean)
    .join(' ')

  // The frame clips the Skeleton to its own radius, so the Skeleton itself
  // stays square-cornered. Skeleton handles reduced motion on its own.
  return (
    <figure className={rootClassName}>
      <div className={styles.inner}>
        <Skeleton aspectRatio={aspectRatio} height={height} radius="0" />
      </div>
      <figcaption className={small ? 'sr-only' : styles.caption}>{caption}</figcaption>
    </figure>
  )
}

export default ProcessingPlaceholder
