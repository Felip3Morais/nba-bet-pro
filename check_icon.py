from PIL import Image
im = Image.open('nba-pro.ico')
print('format', im.format)
print('size', im.size)
frames = getattr(im, 'n_frames', 1)
print('frames', frames)
for i in range(frames):
    im.seek(i)
    print('frame', i, im.size)
