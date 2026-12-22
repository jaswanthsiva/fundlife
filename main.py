from datetime import datetime, timezone
from typing import Literal, Optional
import time

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(
    title="Blood Bridge API",
    description="Emergency blood dispatch, donor registry, and medical fundraiser API for Visakhapatnam.",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def make_id(prefix: int = 0) -> int:
    return int(time.time() * 1000) + prefix


db = {
    "campaigns": [
        {
            "id": 1,
            "title": "Orphanage Med-Kit Support",
            "org_name": "Streecause",
            "category": "Community Health",
            "summary": "Supplying 120 essential first-aid kits, pediatric antibiotics, and ORS packs to three Visakhapatnam care homes.",
            "address": "VIIT Campus, Duvvada",
            "email": "contact@streecause.org",
            "funds_collected": 45000,
            "funds_required": 100000,
            "donors_count": 38,
            "verified": True,
            "created_at": "2026-12-18T08:30:00+00:00",
        },
        {
            "id": 2,
            "title": "Emergency Heart Surgery",
            "org_name": "LifeCare NGO",
            "category": "Critical Care",
            "summary": "Urgent valve replacement surgery for a 9-year-old patient admitted to the pediatric cardiology wing.",
            "address": "MVP Colony, Vizag",
            "email": "help@lifecare.in",
            "funds_collected": 350000,
            "funds_required": 500000,
            "donors_count": 114,
            "verified": True,
            "created_at": "2026-12-15T11:15:00+00:00",
        },
        {
            "id": 3,
            "title": "Thalassemia Blood Drive 2026",
            "org_name": "Vizag Youth Red Cross",
            "category": "Blood Bank",
            "summary": "Funding leukodepleted blood bags, screening kits, and cold-chain storage for monthly transfusion camps.",
            "address": "Beach Road, Visakhapatnam",
            "email": "drive@vizagredcross.org",
            "funds_collected": 82500,
            "funds_required": 120000,
            "donors_count": 64,
            "verified": True,
            "created_at": "2026-12-20T06:00:00+00:00",
        },
    ],
    "blood_requests": [
        {
            "id": 101,
            "hospital": "City Central Hospital",
            "blood_group": "O-",
            "units": 2,
            "loc": "Main Road",
            "status": "Critical",
            "contact": "91234 56780",
            "note": "Trauma ward emergency — universal negative donor required immediately.",
            "created_at": "2026-12-22T14:55:00+00:00",
        },
        {
            "id": 102,
            "hospital": "Metro Emergency Care",
            "blood_group": "B+",
            "units": 3,
            "loc": "MVP Colony",
            "status": "Urgent",
            "contact": "98765 43210",
            "note": "Scheduled bypass surgery prep at 9:00 AM tomorrow.",
            "created_at": "2026-12-22T14:20:00+00:00",
        },
        {
            "id": 103,
            "hospital": "Seven Hills Hospital",
            "blood_group": "AB-",
            "units": 1,
            "loc": "Rockdale Layout",
            "status": "Critical",
            "contact": "94401 22334",
            "note": "ICU platelet replacement support needed.",
            "created_at": "2026-12-22T13:50:00+00:00",
        },
        {
            "id": 104,
            "hospital": "Apollo Health City",
            "blood_group": "A+",
            "units": 2,
            "loc": "Arilova",
            "status": "High",
            "contact": "95500 11223",
            "note": "Maternity ward standby units.",
            "created_at": "2026-12-22T12:40:00+00:00",
        },
        {
            "id": 105,
            "hospital": "Indus Hospitals",
            "blood_group": "O+",
            "units": 2,
            "loc": "Jagadamba",
            "status": "Normal",
            "contact": "90000 55667",
            "note": "Routine orthopedic transfusion reserve.",
            "created_at": "2026-12-22T11:15:00+00:00",
        },
        {
            "id": 106,
            "hospital": "KGH Visakhapatnam",
            "blood_group": "B-",
            "units": 2,
            "loc": "Maharanipeta",
            "status": "Urgent",
            "contact": "91122 33445",
            "note": "Emergency ward transfusion desk, Gate 2.",
            "created_at": "2026-12-22T10:30:00+00:00",
        },
    ],
    "verified_donors": [
        {"id": 201, "name": "P. Jaswanth Siva", "phone": "91111 33333", "blood_group": "B+", "loc": "MVP Colony", "status": "Available", "donations": 5},
        {"id": 202, "name": "Raghavendra", "phone": "98877 66554", "blood_group": "A-", "loc": "NAD Junction", "status": "Available", "donations": 3},
        {"id": 203, "name": "Bhargava", "phone": "99988 77766", "blood_group": "O+", "loc": "Seethammadhara", "status": "Online", "donations": 7},
        {"id": 204, "name": "Sandeep K.", "phone": "94411 22334", "blood_group": "O+", "loc": "Srikakulam", "status": "Available", "donations": 2},
        {"id": 205, "name": "Meera R.", "phone": "98855 44332", "blood_group": "B-", "loc": "Madhurawada", "status": "Online", "donations": 4},
        {"id": 206, "name": "Anil V.", "phone": "91223 34455", "blood_group": "A+", "loc": "Dwaraka Nagar", "status": "Available", "donations": 6},
        {"id": 207, "name": "Sneha P.", "phone": "99887 76655", "blood_group": "O-", "loc": "Pendurthi", "status": "Online", "donations": 9},
        {"id": 208, "name": "Kiran T.", "phone": "90000 22112", "blood_group": "AB-", "loc": "Gajuwaka", "status": "Active", "donations": 3},
        {"id": 209, "name": "Suresh B.", "phone": "91122 88776", "blood_group": "O+", "loc": "Arilova", "status": "Online", "donations": 5},
    ],
    "sos_responses": [],
    "donations": [],
}


class SOSResponse(BaseModel):
    donor_name: str = Field(..., min_length=1)
    phone: str = Field(..., min_length=5)
    blood_group: str = Field(..., min_length=2)
    target_sos: str = Field(..., min_length=1)
    target_id: Optional[int] = None
    eta: str = "20 mins"


class CampaignCreate(BaseModel):
    title: str = Field(..., min_length=2)
    org_name: str = Field(default="Community")
    category: str = Field(default="Medical Aid")
    summary: str = Field(default="")
    address: str = Field(..., min_length=2)
    email: str = Field(..., min_length=3)
    funds_required: int = Field(..., gt=0)


class DonationCreate(BaseModel):
    donor_name: str = Field(..., min_length=1)
    amount: int = Field(..., gt=0)
    message: str = Field(default="")


class BloodRequestCreate(BaseModel):
    hospital: str = Field(..., min_length=2)
    blood_group: str = Field(..., min_length=2)
    units: int = Field(default=1, ge=1, le=20)
    loc: str = Field(..., min_length=2)
    status: Literal["Critical", "Urgent", "High", "Normal", "Fulfilled"] = "Urgent"
    contact: str = Field(..., min_length=5)
    note: str = Field(default="")


class BloodRequestPatch(BaseModel):
    status: Literal["Critical", "Urgent", "High", "Normal", "Fulfilled"]


class DonorCreate(BaseModel):
    name: str = Field(..., min_length=2)
    phone: str = Field(..., min_length=5)
    blood_group: str = Field(..., min_length=2)
    loc: str = Field(..., min_length=2)
    status: Literal["Available", "Online", "Active", "Busy"] = "Available"


class DonorPatch(BaseModel):
    status: Literal["Available", "Online", "Active", "Busy"]


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "blood-bridge-api", "version": "2.0.0"}


@app.get("/api/campaigns")
def get_campaigns():
    return db["campaigns"]


@app.post("/api/campaigns")
def add_campaign(campaign: CampaignCreate):
    new_camp = campaign.model_dump()
    new_camp["id"] = make_id()
    new_camp["funds_collected"] = 0
    new_camp["donors_count"] = 0
    new_camp["verified"] = False
    new_camp["created_at"] = now_iso()
    db["campaigns"].insert(0, new_camp)
    return new_camp


@app.post("/api/campaigns/{campaign_id}/donate")
def donate_campaign(campaign_id: int, donation: DonationCreate):
    campaign = next((c for c in db["campaigns"] if c["id"] == campaign_id), None)
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
    campaign["funds_collected"] += donation.amount
    campaign["donors_count"] = campaign.get("donors_count", 0) + 1
    entry = {
        "id": make_id(),
        "campaign_id": campaign_id,
        "campaign_title": campaign["title"],
        "donor_name": donation.donor_name,
        "amount": donation.amount,
        "message": donation.message,
        "created_at": now_iso(),
    }
    db["donations"].insert(0, entry)
    return {"campaign": campaign, "donation": entry}


@app.delete("/api/campaigns/{campaign_id}")
def delete_campaign(campaign_id: int):
    before = len(db["campaigns"])
    db["campaigns"] = [c for c in db["campaigns"] if c["id"] != campaign_id]
    if len(db["campaigns"]) == before:
        raise HTTPException(status_code=404, detail="Campaign not found")
    return {"status": "deleted", "id": campaign_id}


@app.get("/api/blood-requests")
def get_requests():
    return db["blood_requests"]


@app.post("/api/blood-requests")
def add_request(req: BloodRequestCreate):
    new_req = req.model_dump()
    new_req["id"] = make_id()
    new_req["blood_group"] = new_req["blood_group"].upper()
    new_req["created_at"] = now_iso()
    db["blood_requests"].insert(0, new_req)
    return new_req


@app.patch("/api/blood-requests/{request_id}")
def update_request(request_id: int, patch: BloodRequestPatch):
    req = next((r for r in db["blood_requests"] if r["id"] == request_id), None)
    if not req:
        raise HTTPException(status_code=404, detail="Blood request not found")
    req["status"] = patch.status
    return req


@app.delete("/api/blood-requests/{request_id}")
def delete_request(request_id: int):
    before = len(db["blood_requests"])
    db["blood_requests"] = [r for r in db["blood_requests"] if r["id"] != request_id]
    if len(db["blood_requests"]) == before:
        raise HTTPException(status_code=404, detail="Blood request not found")
    return {"status": "deleted", "id": request_id}


@app.get("/api/verified-donors")
def get_donors():
    return db["verified_donors"]


@app.post("/api/verified-donors")
def add_donor(donor: DonorCreate):
    new_donor = donor.model_dump()
    new_donor["id"] = make_id()
    new_donor["blood_group"] = new_donor["blood_group"].upper()
    new_donor["donations"] = 0
    db["verified_donors"].insert(0, new_donor)
    return new_donor


@app.patch("/api/verified-donors/{donor_id}")
def update_donor(donor_id: int, patch: DonorPatch):
    donor = next((d for d in db["verified_donors"] if d["id"] == donor_id), None)
    if not donor:
        raise HTTPException(status_code=404, detail="Donor not found")
    donor["status"] = patch.status
    return donor


@app.get("/api/sos-responses")
def get_responses():
    return db["sos_responses"]


@app.post("/api/respond-sos")
def respond_sos(response: SOSResponse):
    entry = response.model_dump()
    entry["id"] = make_id()
    entry["blood_group"] = entry["blood_group"].upper()
    entry["created_at"] = now_iso()
    db["sos_responses"].insert(0, entry)
    return entry


@app.get("/api/donations")
def get_donations():
    return db["donations"]


# To run locally: uvicorn main:app --reload
