from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
import jwt
from jwt import PyJWKClient, PyJWTError
import httpx

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

# JWKS Client - caches the JWKS automatically
_jwks_client = None

def get_jwks_client():
    """Get or create JWKS client"""
    global _jwks_client
    if _jwks_client is None:
        _jwks_client = PyJWKClient("http://localhost:3000/api/auth/jwks")
    return _jwks_client

async def get_current_user_id(token: str = Depends(oauth2_scheme)) -> str:
    print(f"DEBUG: Received token: {token[:50]}...") # DEBUG PRINT (truncated)
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    try:
        # Get JWKS client
        jwks_client = get_jwks_client()
        
        # Get the signing key from the token header
        signing_key = jwks_client.get_signing_key_from_jwt(token)
        print(f"DEBUG: Got signing key: {signing_key.key_id}")
        
        # Decode and verify the token
        payload = jwt.decode(
            token, 
            signing_key.key,
            algorithms=["EdDSA"],
            audience="http://localhost:3000",
            issuer="http://localhost:3000"
        )
        print(f"DEBUG: Decoded payload: {payload}")
        
        user_id: str = payload.get("sub")
        if user_id is None:
            print("DEBUG: No 'sub' claim in token")
            raise credentials_exception
            
    except PyJWTError as e:
        print(f"DEBUG: PyJWT Error: {e}")
        raise credentials_exception
    except Exception as e:
        print(f"DEBUG: Unexpected error: {type(e).__name__}: {e}")
        raise credentials_exception
        
    return user_id