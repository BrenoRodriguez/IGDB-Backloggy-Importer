import type { ArtworkType } from '@/constants/artworks.ts'

type MediaDimensions = {
  width: number
  height: number
}

export function filterMediaPerDimensions<T extends MediaDimensions>(
  mediaArray: T[],
) {
  return mediaArray
    .filter((media) => media.width > media.height)
    .sort(
      (a, b) =>
        Math.abs(a.width / a.height - 16 / 9) -
        Math.abs(b.width / b.height - 16 / 9),
    )
}

type Artwork = {
  artwork_type: number
  url: string
}

export function filterArtworkByType<T extends Artwork>(
  artwork: T[],
  artworkTypes: ArtworkType[],
) {
  return artwork
    .filter((artwork) => {
      return artworkTypes.includes(artwork.artwork_type)
    })
    .map((artwork) => artwork.url)
}

type Videos = {
  name?: string
  video_id: string
}

export function filterVideosPerName<T extends Videos>(
  videos: T[] | undefined,
  query: string,
) {
  if (!videos) return []

  const filteredVideos = videos.filter((video) => {
    if (!video.name) return false

    return video.name.toLowerCase().includes(query)
  })

  return filteredVideos.map((trailer) => trailer.video_id)
}

export function filterOtherVideos<T extends Videos>(videos: T[] | undefined) {
  if (!videos) return []

  const filteredVideos = videos.filter((video) => {
    if (!video.name) return true

    return (
      !video.name.toLowerCase().includes('trailer') &&
      !video.name.toLowerCase().includes('teaser') &&
      !video.name.toLowerCase().includes('gameplay video')
    )
  })

  return filteredVideos.map((video) => video.video_id)
}
