from pydantic import BaseModel


class WishlistStatusOut(BaseModel):
    listing_id: int
    wishlisted: bool
