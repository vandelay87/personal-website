import { Button, Typography } from '@akli-dev/ui'
import type { FC, ReactNode } from 'react'

import stateBox from '../../styles/stateBox.module.css'

export interface StateBoxAction {
  label: string
  onClick: () => void
  icon?: ReactNode
}

// The error state only: loading states use a Skeleton of the content
// instead (see each page's `*Loading` fallback).
export interface StateBoxProps {
  icon: ReactNode
  heading: ReactNode
  body: ReactNode
  action?: StateBoxAction
}

const StateBox: FC<StateBoxProps> = ({ icon, heading, body, action }) => {
  return (
    <div className={`${stateBox.box} ${stateBox.error}`}>
      <div className={`${stateBox.icon} ${stateBox.iconError}`}>{icon}</div>
      <Typography variant="heading2" className={stateBox.heading}>
        {heading}
      </Typography>
      <Typography variant="body" className={stateBox.body}>
        {body}
      </Typography>
      {action && (
        <Button
          variant="outline"
          onClick={action.onClick}
          iconLeft={action.icon}
        >
          {action.label}
        </Button>
      )}
    </div>
  )
}

export default StateBox
