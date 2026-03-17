from PIL import Image
im = Image.open('nba-pro.ico').convert('RGBA')
sizes=[256,128,64,48,32,16]
imgs=[]
for s in sizes:
    imgs.append(im.resize((s,s), Image.LANCZOS))
imgs[0].save('nba-pro.ico', format='ICO', sizes=[(s,s) for s in sizes])
print('saved icon')
