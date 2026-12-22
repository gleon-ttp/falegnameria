import numpy as np
def dolce(x0,x1,n,v0,v1):
    t=np.linspace(0,1,n+1); m0,m1=v0*n,v1*n; return ((2*t**3-3*t**2+1)*x0+(t**3-2*t**2+t)*m0+(-2*t**3+3*t**2)*x1+(t**3-t**2)*m1)
# ultimo passaggio: tra le tavole, poi si rallenta davanti al nome, poi si apre l'armadio
FINE=[*np.arange(20,26,.5),*np.arange(26,52,.75),*dolce(52.25,58,30,.5,.10)[:-1],*dolce(58,73,66,.10,0)]
N=len(FINE); STACCO=47+13; POSA=STACCO+42      # fotogrammi in cui il nome si allontana e si posa
