import numpy as np
def dolce(x0,x1,n,v0,v1):
    t=np.linspace(0,1,n+1); m0,m1=v0*n,v1*n; return ((2*t**3-3*t**2+1)*x0+(t**3-2*t**2+t)*m0+(-2*t**3+3*t**2)*x1+(t**3-t**2)*m1)
# ultimo passaggio: tra le tavole, il nome esplode addosso a chi guarda, si ricompone sull'armadio, si aprono le ante
FINE=[*np.arange(20,26,.5),*np.arange(26,52,.75),*dolce(52.25,58.6,52,.5,.05)[:-1],*dolce(58.6,73,68,.05,0)]
N=len(FINE); SCOPPIO=43; APERTE=57; RITORNO=70; PASSO=3; VOLO=32      # fotogrammi: inizio esplosione, lettere sparse, prima lettera che torna, scarto tra le lettere, durata del volo
