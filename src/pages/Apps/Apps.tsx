import { Grid, Link, Typography } from '@akli-dev/ui'
import AppCard from '@components/AppCard'
import type { AppCardProps } from '@components/AppCard'
import type { FC } from 'react'
import paperPlaneImgSrc from '../../assets/paper-plane.webp'
import paperPlaneImgSrcSet from '../../assets/paper-plane.webp?w=320;640;768;1024;1280;1536;1920&format=webp&as=srcset'
import pokedexImgSrc from '../../assets/pokedex.webp'
import pokedexImgSrcSet from '../../assets/pokedex.webp?w=320;640;768;1024;1280;1536;1920&format=webp&as=srcset'
import imgSrc from '../../assets/sand-box.webp'
import imgSrcSet from '../../assets/sand-box.webp?w=320;640;768;1024;1280;1536;1920&format=webp&as=srcset'
import storybookImgSrc from '../../assets/storybook.webp'
import storybookImgSrcSet from '../../assets/storybook.webp?w=320;640;768;1024;1280;1536;1920&format=webp&as=srcset'
import { APP_LINKS } from '../../constants/appLinks'
import { pluralize } from '../../utils/pluralize'
import styles from './Apps.module.css'

const APPS: AppCardProps[] = [
  {
    title: 'Paper Plane',
    description:
      'Shape a paper plane from one A4 sheet, throw it off a hill and chase the all-time leaderboard.',
    image: {
      src: paperPlaneImgSrc,
      srcSet: paperPlaneImgSrcSet,
      alt: "A stick figure on a hill-top about to throw a paper plane over distance markers, beside a panel showing the plane's wing shape",
    },
    href: APP_LINKS.PaperPlane,
    tag: 'Canvas · Game',
  },
  {
    title: 'Storybook',
    description:
      'The interactive design system and component catalog for akli.dev.',
    image: {
      src: storybookImgSrc,
      srcSet: storybookImgSrcSet,
      alt: 'The interactive design system and component catalog for akli.dev',
    },
    href: APP_LINKS.Storybook,
    tag: 'Storybook · Design system',
  },
  {
    title: 'Pokedex',
    description:
      'A searchable encyclopedia of Gen 1 Pokemon, styled after the classic Game Boy Color Pokedex.',
    image: {
      src: pokedexImgSrc,
      srcSet: pokedexImgSrcSet,
      alt: 'A searchable encyclopedia of Gen 1 Pokemon, styled after the classic Game Boy Color Pokedex',
    },
    href: APP_LINKS.Pokedex,
    tag: 'React · AWS',
  },
  {
    title: 'Sand box',
    description:
      'Real-time particle physics simulation of falling sand grains on a black canvas.',
    image: {
      src: imgSrc,
      srcSet: imgSrcSet,
      alt: 'Real-time particle physics simulation of falling sand grains on a black canvas',
    },
    href: APP_LINKS.Sandbox,
    tag: 'Canvas · Physics',
  },
]

const APPS_COUNT_LABEL = pluralize(APPS.length, 'app')

const Apps: FC = () => {
  return (
    <>
      <section className={styles.hero}>
        <Typography variant="caption" as="p" className={styles.eyebrow}>
          Apps &amp; experiments
        </Typography>
        <Typography variant="heading1" className={styles.heading}>
          A few things I built for fun.
        </Typography>
        <Typography variant="bodyLarge" className={styles.lead}>
          A collection of interactive experiments and side projects. Most of
          these started as a way to learn something new or answer a question I
          had about how things work.
        </Typography>
      </section>

      <section className={styles.gridSection} aria-label="App grid">
        <div className={styles.countRow}>
          <span>{APPS_COUNT_LABEL}</span>
        </div>
        <Grid minWidth="md" className={styles.gridSpacing}>
          {APPS.map((app) => (
            <AppCard key={app.href} {...app} />
          ))}
        </Grid>

        <aside
          className={styles.inProgress}
          aria-labelledby="in-progress-heading"
        >
          <Typography
            variant="caption"
            as="p"
            id="in-progress-heading"
            className={styles.eyebrow}
          >
            In progress
          </Typography>
          <Typography variant="body" className={styles.inProgressText}>
            More experiments are in the works. If you want to follow along, I
            usually write up the interesting ones on the blog.
          </Typography>
          <Link
            to="/blog"
            icon="↗"
            nudge="right"
            rotateIcon
            tone="accent"
            className={styles.readBlogLink}
          >
            Read the blog
          </Link>
        </aside>
      </section>
    </>
  )
}

export default Apps
