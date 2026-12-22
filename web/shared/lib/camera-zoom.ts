export async function setCameraZoom(stream: MediaStream | null, zoom: number) {
  try {
    await stream?.getVideoTracks()[0]?.applyConstraints({
      advanced: [{ zoom } as MediaTrackConstraintSet],
    });
  } catch {
    // Some cameras and browsers don't support changing the zoom.
  }
}
