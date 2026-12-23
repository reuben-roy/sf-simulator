"""Small slices of ten fictional San Francisco homes for the street view."""
from math import sin, cos, tau, pi
from scene import rng, wood, oak, dark, brass, ivory, iron, linen, ink, white, bulb, glazed


def envelope(s, paint, trim, base, floor):
    box = s.box
    box((0, 1.7, -.055), (5, 5.8, .11), floor)
    box((0, 1.7, 3.175), (5, 5.8, .11), 'ece8df')
    box((0, 4.66, 1.56), (5, .12, 3.12), paint)
    for side in [-1, 1]:
        box((side*2.56, 1.7, 1.56), (.12, 5.8, 3.12), paint)
    for y in range(22):
        box((0, .034+y*.209, .004), (5, .004, .004), dark)
    def rail(z, h, r, tone):
        box((0, 4.6-r/2, z), (5, r, h), tone)
        for d in [-1, 1]:
            box((d*(2.5-r/2), 1.7, z), (r, 5.8, h), tone)
    if base:
        rail(.422, .842, .022, base)
        rail(.861, .072, .059, trim)
        for i in range(8):
            box((-2.41+i*.689, 4.562, .423), (.046, .051, .842), trim)
        for d in [-1, 1]:
            for i in range(7):
                box((2.466*d, i*.662+.521, .431), (.036, .054, .8), trim)
    rail(.085, .166, .048, trim)
    rail(.176, .024, .058, trim)
    rail(3.084, .072, .104, trim)
    rail(3.023, .053, .078, trim)
    rail(2.985, .028, .062, trim)
    rail(2.746, .024, .034, trim)
    box((0, 4.422, 3.075), (4.573, .063, .091), ivory)
    for d in [-1, 1]:
        box((d*2.259, 1.993, 3.073), (.063, 4.819, .09), ivory)
    s.area((-.62, -.75, 1.85), (.6, 3.31, 1.17), 248, 3.1, 'e6efff')
    s.area((-2.021, .09, 2.802), (.91, 3.811, .388), 346, 1.022, 'ffe6c5')
    s.area((.32, 2.75, 2.96), (0, 2.8, 0), 62, 1.9, 'ffe4ba')


def pendant(s, x, y, z, color=brass, width=.32, globe=False):
    s.vertical(x, y, 3.081, .036, .118, brass, n=18)
    s.vertical(x, y, z+.125, 2.956-z, .012, iron, n=8)
    s.vertical(x, y, z+.113, .102, .043, brass)
    if globe:
        s.round((x, y, z), (width*.81, width*.81, width), bulb, 14)
        for i in range(4):
            s.vertical(x, y, z-width*.06+i*.022, .007, width*.815, ivory, n=22)
    else:
        s.vertical(x, y, z-.111, .259, width, color, .051, 22)
        s.vertical(x, y, z-.125, .014, width*1.013, brass, n=22)
        s.vertical(x, y, z-.129, .008, width*.959, bulb, n=22)
        s.round((x, y, z-.139), (.071, .071, .076), bulb)
    s.area((x, y, z-.23), None, 29, .17, 'ffd29b')


def framed(s, x, y, z, w, h, colors, frame=dark):
    # A cut-paper landscape, made from real shapes behind a shallow mount.
    s.box((x, y, z), (w+.084, .045, h+.084), frame)
    s.box((x, y-.027, z), (w, .017, h), ivory)
    w, h = w*.874, h*.84
    s.box((x, y-.039, z), (w, .011, h), colors[0])
    r = min(w, h)*.129
    s.cylinder((x+.21*w, y-.049, z+.183*h), (x+.21*w, y-.07, z+.183*h), r, colors[1], n=18)
    for k in range(3):
        points = []
        for j in range(14):
            t = j/13
            a = .141*cos(t*6.12+2*k)+.056*sin(t*18.1+1.34*k)+.102-.16*k
            points += [(x+w*(t-.5), y-.072-k*.007, z-h*.5), (x+w*(t-.5), y-.072-k*.007, z+h*a)]
        s.shape(points, [(j, j+2, j+3, j+1) for j in range(0, 26, 2)], colors[k+2])


def plant(s, x, y, z, height, pot='b76038', leaves=15):
    r = height*.128
    s.vertical(x, y, z, .247*height, r*.693, pot, r, 14)
    s.vertical(x, y, z+.219*height, .044*height, r*1.08, pot, n=14)
    s.vertical(x, y, z+.263*height, .009*height, r*.931, dark)
    for i in range(leaves):
        yaw = 2.398*i+rng.random()*.638
        a = .34+.69*i/leaves
        shade = rng.choice(['294736', '426339', '819754', '546d39', '526838', '647b49'])
        l = height*(.26+.31*rng.random())
        tip = (x+l*sin(yaw)*sin(a)*.56, y+l*cos(yaw)*sin(a)*.56, z+height*(.321+.419*cos(a)))
        s.cylinder((x, y, z+.262*height), tip, .0041*height, '35502d', n=4)
        s.round(tip, (l*.136, l*.044, l*.49), shade, 6, (-a, .061, -yaw))


def publications(s, x, y, z, width, height, spine=0):
    p = x
    tones = ['55312c', '743428', '315655', '293443', 'd0baa0', 'a35a37', 'ccc29d', '694e37', '607263', '293243']
    while p < x+width-.036:
        w = min(x+width-p, rng.uniform(.025, .081))
        h = height*rng.uniform(.682, .992)
        v = y+rng.random()*.041
        s.box((p+w/2, v, z+h*.5), (w, .201, h), rng.choice(tones))
        if rng.random()<.52 or spine:
            s.box((p+w/2, v-.104, z+.772*h), (w*.6, .008, .013+rng.random()*.049), rng.choice([ivory, brass, ink]))
        p += w+.004


def shelves(s, x, y, z, w, h, rows, tone=oak):
    s.box((x, y+.128, z+h*.5), (w, .046, h), dark)
    for side in [-1,1]:
        s.box((x+side*(w/2-.022), y, z+h*.5), (.044, .296, h), tone)
    for j in range(rows+1):
        s.box((x, y, z+h*j/rows), (w, .324, .036), tone)
        if j==rows:
            break
        if j%3==1 and j>1:
            plant(s,x+w*.243,y-.008,z+h*j/rows+.021,h/rows*.93,glazed,8)
        publications(s,x-w*.5+.056,y-.025,z+h*j/rows+.021,w*(.51 if j%3==1 and j>1 else 1)-.112,h/rows-.049)


def reading(s):
    envelope(s,'687661',ivory,'516051','9b663fw')
    for side in [-1,1]:
        shelves(s,side*1.744,4.331,.19,1.196,2.429,6,dark)
    s.box((0,4.3,.358),(2.348,.551,.686),dark)
    s.box((0,4.3,.72),(2.369,.589,.059),wood)
    for i in range(4):
        s.box(((i-1.5)*.568,4.007,.387),(.518,.035,.527),wood)
        s.box(((i-1.5)*.568,3.98,.512),(.118,.023,.023),brass)
    framed(s,-.018,4.491,1.875,1.437,1.092,['e5c58c','ffead2','ba7852','7c6657','384c49'])
    plant(s,.711,4.183,.75,.724, 'b1a273')
    s.prop('easy',(-.837,2.32,.012),.434,1,2400)
    s.prop('coffee',(.228,1.271,.009),-.082,.75,840)
    s.prop('books',(.165,1.277,.396),-.264,1.0,315)
    s.prop('lamp',(-.829,4.196,.751),.08,.93,840)
    s.area((-.829,4.018,1.437),None,18,.131,'ffc475')
    plant(s,1.528,1.885,.02,1.614,glazed,27)
    pendant(s,.433,2.63,2.331,'d8b074',.316,True)
    s.box((-.076,1.732,.007),(3.423,2.715,.014),'98442df')
    for d in [-1,1]:
        s.box((-.076+d*1.544,1.732,.016),(.069,2.645,.008),'d7b377')
    for i in range(6):
        s.box((-.118+i*.028,4.191,.764+i*.043),(.42,.297,.043),rng.choice([iron,brass,ivory,wood]),.017*i)



sea = ['adc6cc','ffd7b1','778484','547583','244e54']
terra = ['ead4ac','dc7e43','c97842','a35839','722e2a']
night = ['323f52','ffe7af','495f72','263644','191e27']


def cabinetry(s, x, y, bottom, w, h, n, tone, depth=.55, panel=None):
    step=w/n
    s.box((x,y,bottom+h*.5),(w,depth,h),tone)
    for i in range(n):
        u=x-w*.5+(i+.5)*step
        v=y-depth*.5-.016
        s.box((u,v,bottom+h*.5),(step-.016,.032,h-.019),panel or tone)
        for side in [-1,1]:
            s.box((u+side*(step*.5-.034),v-.018,bottom+h*.5),(.051,.019,h-.02),tone)
            s.box((u,v-.018,bottom+h*.5+side*(h*.5-.035)),(step-.117,.019,.052),tone)
        a=u+(1 if i%2==0 else -1)*(step*.5-.096)
        s.box((a,v-.046,bottom+(.82 if bottom<1 else .18)*h),(.015,.064,.123),brass)


def bottles(s,x,y,z,count,space=.128):
    for k in range(count):
        height=rng.uniform(.235,.335)
        tone=rng.choice(['384b36','2d4230','9e5c31','e1d5b8','335050'])
        a=x+k*space
        s.vertical(a,y,z,height*.644,.045,tone)
        s.vertical(a,y,z+height*.644,height*.15,.045,tone,.019)
        s.vertical(a,y,z+height*.794,height*.205,.019,tone)
        s.vertical(a,y,z+height*.971,.019,.02,brass)
        s.vertical(a,y,z+height*.193,.082,.0458,ivory)


def crockery(s,x,y,z,n,color=white):
    for j in range(n):
        s.vertical(x,y,z+.026*j,.029,.098,color,.147,18)
        s.vertical(x,y,z+.026*j+.029,.008,.148,ivory,n=18)


def cushion(s, x,y,z,tone,angle=0):
    s.round((x,y,z),(.32,.127,.286),tone,12,(.14,.14+angle,angle))
    for d in [-1,1]:
        s.round((x+d*.191,y+.171*d*angle,z+.209-d*(.14+angle)*.234),(.089,.043,.052),tone,6)


def rug(s,x,y,w,l,tone,accent):
    s.box((x,y,.013),(w,l,.016),tone)
    for side in [-1,1]:
        for off in [.104,.201]:
            s.box((x+(w*.5-off)*side,y,.023),(.052,l-.121,.004),accent)
            s.box((x,y+(l*.5-off)*side,.023),(w-.121,.053,.004),accent)
    for j in range(7):
        s.box((x+(j-3)*w*.098,y,.022),(w*.059,w*.059,.005),accent,.7854)


def kitchen(s):
    envelope(s,'e3dbc9',ivory,None,'c29161w')
    jade='466059'
    s.box((0,4.539,1.569),(4.94,.089,1.512),'dee1cd')
    for j in range(5):
        s.box((0,4.492,.975+j*.143),(4.93,.008,.009),'9d9988')
        for i in range(17):
            s.box(((i-8)*.286+.143*(j%2),4.492,1.046+j*.143),(.006,.008,.14),'b1ac9b')
    cabinetry(s,0,4.13,.067,4.826,.821,8,jade,.686,'52695c')
    s.box((0,4.103,.916),(4.89,.812,.069),'e4dfcf')
    for d in [-1,1]:
        cabinetry(s,1.529*d,4.227,1.627,1.76,1.073,3,jade,.489,'52695c')
        s.box((1.53*d,4.227,1.606),(1.82,.544,.042),oak)
        s.box((1.53*d,4.018,1.581),(1.67,.076,.014),bulb)
        s.area((1.53*d,3.986,1.521),(1.53*d,4.251,.863),13,.72,'ffd390')
    s.box((0,4.193,2.345),(.725,.529,.811),ivory)
    s.box((0,4.151,1.965),(1.09,.644,.276),ivory)
    s.box((0,4.137,1.809),(1.171,.705,.075),wood)
    s.box((0,4.047,.964),(1.073,.56,.028),iron)
    s.box((0,3.741,.479),(1.086,.075,.798),iron)
    s.box((0,3.696,.433),(.96,.031,.485),'121921')
    for j in range(6):
        s.cylinder(((j-2.5)*.169,3.67,.778),((j-2.5)*.169,3.605,.778),.034,brass)
    s.prop('kettle',(-.19,4.074,.972),-.661,1.06,830)
    bottles(s,1.219,4.208,.951,4)
    plant(s,-1.756,4.128,.948,.731,ivory,18)
    s.prop('board',(-1.091,4.094,.949),.11,.98,125)
    s.prop('onion',(-1.118,4.066,.99),.047,1.3,165)
    cabinetry(s,-.18,1.991,.082,2.54,.821,4,oak,.896,wood)
    s.box((-.18,1.966,.937),(2.774,1.137,.071),'f0ebdc')
    for i in [-1,1]:
        pendant(s,-.18+i*.692,1.896,2.24,'254341',.283)
        s.prop('bar',(-.206+i*.681,1.127,.013),i*.092,1,540)
    crockery(s,-1.021,2.139,.974,4)
    s.prop('bowl',(.496,1.836,.974),0,1.241,372)
    for j in range(7):
        a=j*1.047
        s.round((.496+.093*sin(a),1.836+.093*cos(a),1.095 if j<6 else 1.17),
                (.054,.054,.059),rng.choice(['e2a124','ee9925','a44829','bfc959']),8)
    plant(s,1.763,3.027,0,1.464,'a05532',20)


def studio(s):
    envelope(s,'d8c9b4',white,None,'96734fw')
    framed(s,-1.381,4.515,1.797,1.236,1.393,sea)
    framed(s,.059,4.496,1.531,1.194,1.008,terra,oak)
    framed(s,1.421,4.526,1.969,.961,.792,night)
    s.box((0,4.085,.807),(4.494,.698,.078),oak)
    for d in [-1,1]:
        s.box((2.061*d,4.085,.397),(.132,.567,.798),oak)
    publications(s,-1.18,4.037,.849,.68,.319)
    s.prop('task',(-1.547,4.048,.85),-.37,1.23,698)
    s.area((-1.31,3.848,1.476),None,26,.12)
    plant(s,1.85,4.013,.849,1.11,glazed)
    for k in range(5):
        s.box((1.68-k*.067,3.439-.084*k,.521),(.751,.07,1.074),[wood,ivory,oak,white,linen][k],(-.16,.082,.034*k))
    # A freestanding studio easel with a work in progress facing the street.
    for d in [-1,1]:
        s.cylinder((-.438+d*.627,2.034,.014),(-.438+d*.086,2.379,2.42),.042,wood,n=6)
    s.cylinder((-.438,3.196,.014),(-.438,2.395,2.185),.048,oak,n=6)
    s.box((-.438,2.258,1.339),(.092,.108,2.276),oak)
    s.box((-.438,2.013,.929),(1.454,.224,.054),wood)
    framed(s,-.438,2.062,1.559,1.286,1.132,['e0ba7c','fae7ba','bd654a','447476','174457'],oak)
    for k in range(6):
        s.vertical(-.986+k*.121,1.956,.958,.086,.045,['8c4238',ivory,ink,glazed,'a65e22','293f45'][k])
    s.prop('stool',(.864,2.116,.018),.31,1.244,532)
    s.prop('case',(.918,1.278,.019),-.156,1.18,736)
    s.vertical(.963,1.248,.693,.197,.092,ink)
    for i in range(9):
        s.cylinder((.963,1.248,.707),(.809+rng.random()*.272,1.189+.144*rng.random(),1.011+rng.random()*.194),.011,oak,n=5)
    pendant(s,.821,2.542,2.376,'8e3e29',.359)
    plant(s,-1.842,1.632,.013,1.698,'bd733f',22)


def dining(s):
    envelope(s,'b3836a',ivory,'e4d2b0','844e31w')
    cabinetry(s,-.221,4.238,.049,3.649,.871,6,dark)
    s.box((-.221,4.219,.953),(3.696,.661,.066),wood)
    for i in range(3):
        framed(s,-.221+(i-1)*.967,4.481,1.928,.747,1.121,[sea,terra,night][i],brass)
    bottles(s,.83,4.101,.986,5)
    s.prop('lamp',(-1.447,4.167,.987),.17,.96,532)
    s.area((-1.447,4.073,1.587),None,30,.111)
    rug(s,0,2.134,3.51,2.632,'244452f','d2ab71')
    s.prop('table',(0,2.166,.024),0,1.051,1200)
    for d in [-1,1]:
        for k in [-1,1]:
            s.prop('chair',(.586*d,2.166+.714*k,.028),pi if k<0 else 0,1.075,470)
            crockery(s,.586*d,2.166+.375*k,.853,1)
            u=.586*d+.205
            s.vertical(u,2.166+.273*k,.856,.133,.043,glazed,.053)
    s.vertical(0,2.182,.856,.177,.128,ivory,.079,16)
    s.vertical(0,2.182,1.033,.084,.079,ivory,n=16)
    for i in range(12):
        a=i*2.399
        p=(sin(a)*rng.uniform(.082,.227),2.182+cos(a)*.147,1.312+rng.random()*.218)
        s.cylinder((0,2.183,1.066),p,.006,'3b653c',n=5)
        s.round(p,(.069,.061,.064),rng.choice(['aa3a39',ivory,'edb83f','c46a37']),8)
    pendant(s,0,2.169,2.181,iron,.43)
    plant(s,1.839,2.948,.024,1.947,'793f2c',23)



def bedroom(s):
    envelope(s,'385362','c7c3ae','2b4854','825637w')
    rug(s,0,1.811,3.782,2.769,'a87157f','e2c098')
    s.box((0,3.984,.814),(2.397,.242,1.34),dark)
    for i in range(11):
        s.box(((i-5)*.197,3.841,1.04),(.149,.096,.826),oak)
    s.box((0,2.609,.319),(2.181,2.497,.428),dark)
    s.box((0,2.598,.589),(2.146,2.435,.258),linen)
    s.box((0,2.338,.738),(2.209,2.017,.172),'b1c1bdf')
    s.box((0,3.195,.84),(2.243,.364,.092),linen)
    for i in range(2):
        s.box(((i-.5)*2.177,2.342,.578),(.065,2.032,.398),'a8b6b2f')
        s.round(((i-.5)*1.014,3.483,.917),(.527,.341,.194),linen,14,(.471,.024,.028*i))
        cushion(s,(i-.5)*.881,3.238,.983,'b06741f',i*.25-.125)
        a=(i-.5)*3.285
        cabinetry(s,a,3.913,.154,.697,.551,2,wood)
        s.box((a,3.911,.728),(.749,.612,.049),oak)
        s.vertical(a,3.92,.754,.29,.133,brass,.047)
        s.vertical(a,3.92,1.044,.281,.228,'efd3a0',.164,20)
        s.vertical(a,3.92,1.32,.012,.166,bulb,n=20)
        s.area((a,3.924,1.33),None,24,.166,'ffca8c')
    s.prop('alarm',(-1.467,3.755,.754),-.38,.81,310)
    s.box((0,1.758,.869),(2.284,.641,.11),'965237f')
    for j in range(7):
        s.box((0,1.519+j*.073,.927),(2.289,.014,.012),'d3996cf')
    framed(s,0,4.481,2.123,1.661,.852,sea,oak)
    s.prop('stool',(-1.377,1.234,.027),.09,1.147,530)
    plant(s,1.744,1.593,.019,1.367,'854c31')
    pendant(s,-.992,1.772,2.472,white,.291,True)


def music(s):
    envelope(s,'8b513c',oak,'553827w','764027w')
    for d in [-1,1]:
        for j in range(25):
            s.box((d*(1.212+j*.047),4.526,1.775),(.025,.124,1.72),wood)
        s.box((1.773*d,4.362,1.196),(.684,.321,.053),dark)
        s.box((1.773*d,4.322,1.554),(.455,.337,.663),iron)
        for z,r in [(1.439,.164),(1.745,.077)]:
            s.cylinder((1.773*d,4.166,z),(1.773*d,4.132,z),r,oak,n=16)
            s.cylinder((1.773*d,4.132,z),(1.773*d,4.091,z),r*.846,ink,r*.383,16)
    for i in range(3):
        x=(i-1)*.672
        col=[glazed,'e7ba5b','d68851'][i]
        s.box((x,4.525,2.049),(.598,.06,.598),iron)
        s.box((x,4.488,2.049),(.513,.031,.513),col)
        s.cylinder((x,4.46,2.049),(x,4.451,2.049),.231,iron,n=25)
        s.cylinder((x,4.45,2.049),(x,4.44,2.049),.069,ivory,n=16)
    # Upright with strings behind the walnut case and an open score.
    s.box((0,3.861,.741),(1.824,.538,1.381),'36231dw')
    s.box((0,3.847,1.455),(1.961,.629,.066),dark)
    s.box((0,3.61,1.111),(1.695,.082,.461),wood)
    s.box((0,3.378,.767),(1.864,.501,.112),dark)
    for d in [-1,1]:
        s.box((.851*d,3.252,.397),(.102,.128,.795),dark)
        s.box((.851*d,3.447,.883),(.102,.591,.102),wood)
        s.box((.135*d,3.482,.131),(.072,.269,.042),brass)
        s.box((d*.137,3.486,1.12),(.262,.034,.361),ivory,(-.21,0,d*.089))
        for i in range(8):
            s.box((d*.137,3.451+i*.0061,1.016+.031*i),(.212,.012,.006),ink)
    for i in range(52):
        x=(i-25.5)*.0299
        s.box((x,3.266,.845),(.028,.209,.041),ivory)
        if i%7 not in (1,4) and i<51:
            s.box((x+.0149,3.306,.876),(.016,.137,.041),iron)
    s.box((0,2.461,.492),(1.19,.457,.122),'25282cf')
    for d in [-1,1]:
        s.box((.524*d,2.461,.229),(.078,.358,.452),dark)
    for j in range(2):
        u=-1.764+j*.547
        s.box((u,2.689,.28),(.521,.53,.44),oak)
        publications(s,u-.242,2.632,.463,.474,.381,1)
    s.prop('easy',(1.446,1.701,.03),-.856,.864,1540)
    rug(s,0,1.786,3.74,2.471,'314854f','cf9a65')
    plant(s,1.357,3.403,.019,1.443,ivory)
    pendant(s,-.767,1.952,2.272,'253d40',.38)
    s.prop('lamp',(-.708,3.803,1.499),.043,.678,654)
    s.area((-.709,3.541,1.883),None,34,.113,'ffb670')


def office(s):
    envelope(s,'9da19a',ivory,None,'a87a50w')
    shelves(s,-1.641,4.308,.168,1.172,2.351,6,wood)
    # Cork board and pinned sketches.
    s.box((.674,4.49,1.878),(2.739,.112,1.369),dark)
    s.box((.674,4.421,1.878),(2.624,.049,1.254),'ac7747w')
    for i in range(8):
        x=-.334+i*.284+rng.random()*.19
        z=1.55+.529*(i%2)+rng.random()*.172
        y=4.38-.007*i
        s.box((x,y,z),(.311,.011,.372),rng.choice([ivory,white,'d3af69','b8c6bf']),(0,.221*rng.random()-.11,0))
        s.round((x,y-.011,z+.15),(.019,.013,.019),'863526',6)
        if i%3:
            s.box((x,y-.01,z+.034),(.231,.011,.146),[ink,glazed,wood][i%3])
        for j in range(3):
            s.box((x,y-.011,z-.07-.031*j),(.233,.016,.011),ink)
    s.prop('desk',(.089,2.621,.019),pi,1.23,1568)
    s.prop('chair',(.247,3.464,.01),-.256,1.275,716)
    s.prop('task',(-.779,2.657,.996),-.361,1.312,663)
    s.area((-.513,2.438,1.475),None,29,.143,'ffce9d')
    s.prop('laptop',(.196,2.621,.996),pi-.234,.868,688)
    s.prop('books',(.788,2.496,.996),.198,1.12,342)
    s.vertical(.606,2.837,.996,.169,.065,glazed)
    for j in range(7):
        s.cylinder((.606,2.837,1.043),(.535+rng.random()*.14,2.785+rng.random()*.1,1.276+rng.random()*.089),.009,rng.choice([ink,oak,wood]),n=5)
    rug(s,.243,2.523,3.32,2.216,'5c767af','d8c6a0')
    plant(s,1.846,2.095,.014,2.153,'a36238',30)
    pendant(s,.646,2.941,2.396,brass,.277)


def sitting(s):
    envelope(s,'d6bca2',ivory,'c8b18f','b58554w')
    framed(s,0,4.476,1.918,1.953,1.351,night,wood)
    s.prop('settee',(.063,3.586,.011),0,1.136,2700)
    for d in [-1,1]:
        cushion(s,d*1.166,3.487,.821,'8e4c35f',-d*.24)
        cushion(s,d*.853,3.463,.803,'cea15ef',d*.17)
    rug(s,0,1.832,3.745,2.554,'a54d37f','ebc493')
    s.prop('coffee',(.058,1.881,.03),.083,1.068,1034)
    s.prop('bowl',(.453,1.778,.59),0,.97,451)
    for i in range(3):
        s.box((-.411,1.863,.611+i*.051),(.388,.257,.049),[ink,ivory,glazed][i],-.054*i)
    s.prop('easy',(-1.719,1.623,.029),2.102,.796,1420)
    plant(s,1.892,1.419,.021,1.698,ivory,22)
    s.vertical(1.966,3.402,.021,.036,.213,iron)
    s.vertical(1.966,3.402,.057,1.764,.031,brass)
    s.vertical(1.966,3.402,1.531,.371,.327,linen,.268,20)
    s.area((1.966,3.402,1.514),None,36,.109,'ffbe76')
    pendant(s,-.824,2.461,2.259,ivory,.312,True)



def nursery(s):
    envelope(s,'a2bbba','f6e2d0','c7dbcf','c19770w')
    cabinetry(s,1.436,4.116,.084,1.527,.941,3,ivory,.671,'f1dfab')
    s.box((1.436,4.116,1.046),(1.571,.708,.065),oak)
    s.prop('books',(1.764,4.041,1.081),-.13,1.117,279)
    # Layered clouds and a crescent, with a suspended wooden mobile.
    s.cylinder((-1.303,4.503,2.221),(-1.303,4.437,2.221),.345,'ffd680',n=30)
    s.cylinder((-1.191,4.43,2.338),(-1.191,4.419,2.338),.278,'a2bbba',n=30)
    for x,z in [(-.369,1.804),(-1.746,1.601),(1.414,2.161)]:
        for j in range(3):
            s.round((x+(j-1)*.188,4.393,z+.076*(j%2)),(.202,.081,.115+.071*(j%2)),ivory,10)
    for i in range(12):
        a=2.39*i
        x=.105+.589*sin(a)
        y=2.841+.589*cos(a)
        z=2.074+.179*sin(1.45*i)
        s.cylinder((.105,2.841,2.863),(x,y,2.518),.013,wood,n=5)
        s.vertical(x,y,z,2.52-z,.005,brass,n=4)
        s.round((x,y,z),(.083,.072,.099),[oak,'b25838','e4b047',glazed,linen][i%5],8)
    s.vertical(.105,2.841,2.836,.281,.017,brass)
    s.box((-.858,3.456,.347),(1.88,.955,.156),wood)
    s.box((-.858,3.456,.497),(1.796,.899,.175),linen)
    for d in [-1,1]:
        s.box((-.858,.511*d+3.456,1.057),(1.967,.082,.069),oak)
        s.box((-.858+.945*d,3.456,1.059),(.078,1.079,.067),oak)
        for i in range(17):
            s.box((-.858+(i-8)*.119,3.456+.511*d,.649),(.043,.041,.794),ivory)
        for i in range(8):
            s.box((-.858+.945*d,3.456+(i-3.5)*.119,.649),(.043,.041,.788),ivory)
        for side in [-1,1]:
            s.box((-.858+.945*d,3.456+.511*side,.572),(.081,.08,1.123),oak)
    rug(s,-.36,1.678,3.492,2.146,'dfb780f','f3dcba')
    s.prop('easy',(1.426,2.383,.037),-.354,.971,1440)
    cushion(s,1.428,2.426,.649,'bc643df',.024)
    for j in range(6):
        s.box((-.979+.172*(j%3),1.384+.042*(j//3),.104+.16*(j//3)),(.156,.156,.156),
              [glazed,oak,'cd6741','91a350','e3b741',ivory][j],.041*j)
    s.round((-.064,1.769,.219),(.193,.193,.193),'b15035',14)
    pendant(s,-1.344,1.573,2.477,ivory,.227,True)


def garden(s):
    envelope(s,'bcb699',oak,'84917a','c2a076w')
    for i in range(9):
        a=(i-4)*.423
        s.box((a,4.506,1.877),(.026,.037,1.634),wood)
        s.box((0,4.473,1.099+i*.196),(3.599,.037,.027),wood)
    s.box((0,4.111,.878),(4.064,.801,.079),wood)
    for d in [-1,1]:
        s.box((d*1.76,4.138,.419),(.128,.672,.843),dark)
        s.box((d*1.776,2.112,.542),(.626,1.901,.088),oak)
        for k in [-1,1]:
            s.box((d*1.776,2.112+.804*k,.254),(.512,.062,.509),wood)
        for k in range(3):
            plant(s,d*1.773,2.116+(k-1)*.688,.586,[1.18,.624,1.623][k if d>0 else 2-k],
                  rng.choice(['ac562f',ivory,glazed]),13)
        s.vertical(d*1.37,3.681,1.96,.198,.111,'87452c',.156)
        for angle in [0,2.094,4.188]:
            s.cylinder((d*1.37+.156*cos(angle),3.681+.156*sin(angle),2.161),(d*1.37,3.681,3.124),.009,wood,n=5)
        for j in range(7):
            x=d*1.37+sin(j*2.399)*.164
            y=3.681+cos(j*2.399)*.164
            end=2.18-rng.uniform(.248,.684)
            s.cylinder((x,y,2.164),(x,y,end),.011,'325432',n=4)
            for k in range(5):
                s.round((x+.047*sin(k*2.399),y+.04*cos(k*2.399),end+k*.076),
                        (.063,.037,.084),rng.choice(['597538','739249','354c2a']),6,(.23,.576*k,-1.33*k))
    for i in range(6):
        x=(i-2.5)*.629
        plant(s,x,4.031,.921,[.613,1.138,.792,1.52,.636,.842][i],['a6582c','77412a',ivory,glazed][i%4],11)
    s.prop('round',(.06,2.419,.015),0,.916,1024)
    s.prop('chair',(.792,2.451,.019),-1.41,1.07,658)
    plant(s,.032,2.473,.937,.73,'84464a',11)
    s.prop('kettle',(-.312,2.322,.941),.241,.936,512)
    pendant(s,-.327,2.094,2.444,'364b37',.266)


def design(s, slot):
    rng.seed(7561+slot*8843)
    [reading, kitchen, studio, dining, bedroom, music, office, sitting, nursery, garden][slot](s)
    if slot in [0,3,5]:
        x,y,z,k={0:(-.829,4.196,.751,.93),3:(-1.447,4.167,.987,.96),5:(-.708,3.803,1.499,.678)}[slot]
        # The thin transparency-mapped shade isn't part of the decimated base.
        s.vertical(x,y,z+.553*k,.324*k,.25*k,linen,.174*k,n=20)
        s.vertical(x,y,z+.552*k,.019*k,.25*k,brass,n=20)
        s.vertical(x,y,z+.566*k,.006,.235*k,bulb,n=20)
    # Shallow pieces on the side walls give depth when the street camera
    # moves parallel to the glass. Nothing here is fixed to the camera.
    if slot in [0,1,2,3,4,6,7,9]:
        d=-1 if slot%2==0 else 1
        for j in range(2):
            lo=len(s.points)
            framed(s,0,0,1.912,.672,1.094,[night,sea,terra][(j+slot)%3],dark if d>0 else oak)
            for i in range(lo,len(s.points)):
                u,v,h=s.points[i]
                s.points[i]=(d*(2.453+v),2.254+j*.947-d*u,h)
    if slot in [1,3,5,6]:
        d=-1 if slot%2 else 1
        x,y,z=2.464*d,2.229,2.115
        s.cylinder((x,y,z),(x-.072*d,y,z),.291,dark,n=32)
        x-=.073*d
        s.cylinder((x,y,z),(x-.008*d,y,z),.253,ivory,n=32)
        for i in range(12):
            t=tau*i/12
            s.box((x-.012*d,y+.224*sin(t),z+.224*cos(t)),(.014,.022,.036),ink,(-t,0,0))
        for a,length in [(1.38,.187),(-.92,.121)]:
            s.cylinder((x-.027*d,y,z),(x-.027*d,y+sin(a)*length,z+cos(a)*length),.009,iron,n=6)
