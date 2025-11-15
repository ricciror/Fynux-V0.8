// src/controllers/crm.controller.ts
import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { prisma } from '../db';
// 1. TAMBAHKAN PipelineStage
import { Prisma, PipelineStage } from '@prisma/client';

// Helper function (Tidak berubah)
const getBusinessIdFromUserId = async (userId: number) => {
  console.log(`[getBusinessIdFromUserId] Mencari bisnis untuk userId: ${userId}`);
  const business = await prisma.business.findUnique({ where: { ownerUserId: userId }, select: { id: true } });
  console.log(`[getBusinessIdFromUserId] Hasil pencarian bisnis:`, business);
  return business?.id;
};

// 1. CREATE Contact (Tidak berubah)
export const createContact = async (req: AuthRequest, res: Response) => {
  console.log('--- createContact Controller START ---');
  console.log('Request User:', req.user);
  console.log('Request Body:', req.body);

  if (!req.user || typeof req.user.userId !== 'number') {
    console.error('createContact: FATAL - req.user.userId tidak ditemukan setelah authMiddleware!');
    return res.status(500).json({ message: 'Kesalahan server: User tidak terautentikasi dengan benar.' });
  }
  const userId = req.user.userId;

  const {
    name, phone, email, source, status, stage, notes,
    nextFollowUpAt, assignedToId, lifetimeValue, lastOrderAt,
    preferredProduct, tags, companyName, industry, address
  } = req.body;

  if (!name || !phone) {
    console.log('createContact: Validasi gagal - Nama/Telepon kosong.');
    return res.status(400).json({ message: 'Nama dan Telepon wajib diisi.' });
  }

  try {
    console.log(`createContact: Mencari Business ID untuk userId ${userId}...`);
    const businessId = await getBusinessIdFromUserId(userId);
    if (!businessId) {
      console.log('createContact: Business ID tidak ditemukan.');
      return res.status(404).json({ message: 'Bisnis tidak ditemukan' });
    }
    console.log('createContact: Business ID ditemukan:', businessId);

    const contactData: Prisma.ContactCreateInput = {
        business: { connect: { id: businessId } },
        name,
        phone,
        email,
        source: source || 'OTHER',
        status: status || 'LEAD',
        stage: stage || 'NEW',
        notes,
        lastContactAt: req.body.lastContactAt ? new Date(req.body.lastContactAt) : null,
        nextFollowUpAt: nextFollowUpAt ? new Date(nextFollowUpAt) : null,
        ...(assignedToId && { assignedTo: { connect: { id: Number(assignedToId) } } }),
        lifetimeValue: lifetimeValue ? parseFloat(lifetimeValue) : null,
        lastOrderAt: lastOrderAt ? new Date(lastOrderAt) : null,
        preferredProduct,
        tags,
        companyName,
        industry,
        address
    };
    console.log('createContact: Data siap dikirim ke Prisma:', contactData);

    console.log('createContact: Mencoba membuat kontak di Prisma...');
    const newContact = await prisma.contact.create({
      data: contactData,
    });
    console.log('createContact: Kontak berhasil dibuat! ID:', newContact.id);

    res.status(201).json(newContact);
    console.log('--- createContact Controller END (Success) ---');

  } catch (error) {
    console.error("!!! createContact Controller ERROR !!!");
    console.error("Error creating contact:", error);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
       console.log('createContact: Error Prisma P2002 (Unique constraint)');
       return res.status(409).json({ message: `Gagal: ${error.meta?.target} sudah digunakan.` });
    }
    res.status(500).json({ message: 'Server error saat membuat kontak' });
    console.log('--- createContact Controller END (Error) ---');
  }
};

// 2. GET All Contacts (Tidak berubah)
export const getAllContacts = async (req: AuthRequest, res: Response) => {
    console.log('--- getAllContacts Controller START ---');
    if (!req.user || typeof req.user.userId !== 'number') {
        console.error('getAllContacts: FATAL - req.user.userId tidak valid!');
        return res.status(500).json({ message: 'Kesalahan server: User tidak terautentikasi dengan benar.' });
    }
    const userId = req.user.userId;
    
    try {
        const businessId = await getBusinessIdFromUserId(userId);
        if (!businessId) { 
            console.log('getAllContacts: Bisnis tidak ditemukan.'); 
            return res.json([]); 
        }
        console.log(`getAllContacts: Mengambil kontak untuk businessId ${businessId}...`);
        const contacts = await prisma.contact.findMany({ where: { businessId }, orderBy: { createdAt: 'desc' } });
        console.log(`getAllContacts: Ditemukan ${contacts.length} kontak.`);
        res.json(contacts);
        console.log('--- getAllContacts Controller END (Success) ---');
    } catch (error) {
        console.error("!!! getAllContacts Controller ERROR !!!");
        console.error("Error fetching contacts:", error);
        res.status(500).json({ message: 'Server error saat mengambil kontak' });
        console.log('--- getAllContacts Controller END (Error) ---');
    }
};

// 3. GET Contact by ID (Tidak berubah)
export const getContactById = async (req: AuthRequest, res: Response) => {
  console.log(`--- getContactById Controller START (ID: ${req.params.id}) ---`);
  if (!req.user || typeof req.user.userId !== 'number') {
      console.error('getContactById: FATAL - req.user.userId tidak valid!');
      return res.status(500).json({ message: 'Kesalahan server: User tidak terautentikasi dengan benar.' });
  }
  const userId = req.user.userId;
  const { id } = req.params;

  try {
    const businessId = await getBusinessIdFromUserId(userId);
    if (!businessId) {
        console.log('getContactById: Business ID tidak ditemukan.');
        return res.status(404).json({ message: 'Bisnis tidak ditemukan' });
    }

    console.log(`getContactById: Mencari kontak ID ${id}...`);
    const contact = await prisma.contact.findUnique({
      where: { id: String(id) },
    });
    console.log(`getContactById: Hasil pencarian:`, contact ? `Ditemukan (Business ID: ${contact.businessId})` : 'Tidak ditemukan');

    if (!contact || contact.businessId !== businessId) {
        return res.status(404).json({ message: 'Kontak tidak ditemukan' });
    }
    
    res.json(contact);
    console.log('--- getContactById Controller END (Success) ---');
  } catch (error) {
      console.error("!!! getContactById Controller ERROR !!!");
      console.error(`Error fetching contact ${id}:`, error);
      res.status(500).json({ message: 'Server error' });
      console.log('--- getContactById Controller END (Error) ---');
  }
};

// 4. UPDATE Contact by ID (Tidak berubah)
export const updateContact = async (req: AuthRequest, res: Response) => {
  console.log(`--- updateContact Controller START (ID: ${req.params.id}) ---`);
  console.log('Request Body:', req.body);
  if (!req.user || typeof req.user.userId !== 'number') {
      console.error('updateContact: FATAL - req.user.userId tidak valid!');
      return res.status(500).json({ message: 'Kesalahan server: User tidak terautentikasi dengan benar.' });
  }
  const userId = req.user.userId;
  const { id } = req.params;
  const updateData = req.body;

  try {
    const businessId = await getBusinessIdFromUserId(userId);
    if (!businessId) {
        console.log('updateContact: Business ID tidak ditemukan.');
        return res.status(404).json({ message: 'Bisnis tidak ditemukan' });
    }

    console.log(`updateContact: Mengecek existing kontak ID ${id}...`);
    const existingContact = await prisma.contact.findUnique({ where: { id: String(id) } });
    if (!existingContact || existingContact.businessId !== businessId) {
        return res.status(404).json({ message: 'Kontak tidak ditemukan' });
    }
    console.log(`updateContact: Kontak ditemukan, mencoba update...`);

    const dataToUpdate: any = {};
    Object.keys(updateData).forEach(key => {
        if (['lastContactAt', 'nextFollowUpAt', 'lastOrderAt'].includes(key)) {
            dataToUpdate[key] = updateData[key] ? new Date(updateData[key]) : null;
        } else if (key === 'lifetimeValue') {
            dataToUpdate[key] = updateData[key] ? parseFloat(updateData[key]) : null;
        } else if (key === 'assignedToId') {
            dataToUpdate['assignedTo'] = updateData[key] 
                ? { connect: { id: Number(updateData[key]) } } 
                : { disconnect: true };
        } else {
            if (key !== 'id' && key !== 'businessId' && key !== 'createdAt' && key !== 'updatedAt') {
                 dataToUpdate[key] = updateData[key];
            }
        }
    });
    console.log('updateContact: Data siap diupdate:', dataToUpdate);

    const updatedContact = await prisma.contact.update({
      where: { id: String(id) },
      data: dataToUpdate as Prisma.ContactUpdateInput,
    });
    console.log('updateContact: Kontak berhasil diupdate.');

    res.json(updatedContact);
    console.log('--- updateContact Controller END (Success) ---');
  } catch (error) {
      console.error("!!! updateContact Controller ERROR !!!");
      console.error(`Error updating contact ${id}:`, error);
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          console.log('updateContact: Error Prisma P2002 (Unique constraint)');
          return res.status(409).json({ message: `Gagal: ${error.meta?.target} sudah digunakan.` });
      }
      res.status(500).json({ message: 'Server error' });
      console.log('--- updateContact Controller END (Error) ---');
  }
};

// 5. DELETE Contact by ID (Tidak berubah)
export const deleteContact = async (req: AuthRequest, res: Response) => {
  console.log(`--- deleteContact Controller START (ID: ${req.params.id}) ---`);
  if (!req.user || typeof req.user.userId !== 'number') {
      console.error('deleteContact: FATAL - req.user.userId tidak valid!');
      return res.status(500).json({ message: 'Kesalahan server: User tidak terautentikasi dengan benar.' });
  }
  const userId = req.user.userId;
  const { id } = req.params;

  try {
    const businessId = await getBusinessIdFromUserId(userId);
    if (!businessId) {
        console.log('deleteContact: Business ID tidak ditemukan.');
        return res.status(404).json({ message: 'Bisnis tidak ditemukan' });
    }

    console.log(`deleteContact: Mengecek existing kontak ID ${id}...`);
    const existingContact = await prisma.contact.findUnique({ where: { id: String(id) } });
    if (!existingContact || existingContact.businessId !== businessId) {
        return res.status(440).json({ message: 'Kontak tidak ditemukan' });
    }
    console.log(`deleteContact: Kontak ditemukan, mencoba hapus...`);

    await prisma.contact.delete({
      where: { id: String(id) },
    });
    console.log('deleteContact: Kontak berhasil dihapus.');

    res.json({ message: 'Kontak berhasil dihapus' });
    console.log('--- deleteContact Controller END (Success) ---');
  } catch (error) {
      console.error("!!! deleteContact Controller ERROR !!!");
      console.error(`Error deleting contact ${id}:`, error);
      res.status(500).json({ message: 'Server error' });
      console.log('--- deleteContact Controller END (Error) ---');
  }
};

// 6. SEARCH Contacts (Tidak berubah)
export const searchContacts = async (req: AuthRequest, res: Response) => {
  // Validasi req.user
  if (!req.user || typeof req.user.userId !== 'number') {
      console.error('searchContacts: FATAL - req.user.userId tidak valid!');
      return res.status(500).json({ message: 'Kesalahan server: User tidak terautentikasi.' });
  }
  const userId = req.user.userId;
  const { q } = req.query; // Ambil query pencarian dari URL (?q=...)

  console.log(`--- searchContacts Controller START (Query: "${q}") ---`);

  if (!q || typeof q !== 'string') {
    return res.status(400).json({ message: 'Parameter query "q" wajib diisi.' });
  }

  try {
    const businessId = await getBusinessIdFromUserId(userId);
    if (!businessId) {
      return res.status(404).json({ message: 'Bisnis tidak ditemukan' });
    }

    console.log(`searchContacts: Mencari kontak di businessId ${businessId} dengan query: "${q}"`);

    const contacts = await prisma.contact.findMany({
      where: {
        businessId: businessId, // Pastikan businessId adalah number
        OR: [
          // Hapus 'mode: "insensitive"' karena tidak didukung MySQL
          { name: { contains: q } },
          { email: { contains: q } },
          { phone: { contains: q } },
          { companyName: { contains: q } },
        ],
      },
      take: 10, // Batasi hasil pencarian
      orderBy: { name: 'asc' },
    });

    console.log(`searchContacts: Ditemukan ${contacts.length} kontak.`);
    res.json(contacts);
    console.log('--- searchContacts Controller END (Success) ---');

  } catch (error) {
    console.error("!!! searchContacts Controller ERROR !!!", error);
    res.status(500).json({ message: 'Server error saat mencari kontak' });
    console.log('--- searchContacts Controller END (Error) ---');
  }
};

// ===========================================
// === 7. FUNGSI BARU: UPDATE STAGE (KANBAN) ===
// ===========================================
export const updateContactStage = async (req: AuthRequest, res: Response) => {
  console.log(`--- updateContactStage Controller START (ID: ${req.params.id}) ---`);
  console.log('Request Body:', req.body);

  if (!req.user || typeof req.user.userId !== 'number') {
    console.error('updateContactStage: FATAL - req.user.userId tidak valid!');
    return res.status(500).json({ message: 'Kesalahan server: User tidak terautentikasi.' });
  }
  const userId = req.user.userId;
  const { id } = req.params;
  const { stage } = req.body;

  // 1. Validasi input stage
  if (!stage || !Object.values(PipelineStage).includes(stage as PipelineStage)) {
    console.log(`updateContactStage: Validasi gagal - Stage tidak valid: ${stage}`);
    return res.status(400).json({
      message: 'Invalid stage value. Must be one of: ' + Object.values(PipelineStage).join(', '),
    });
  }

  try {
    const businessId = await getBusinessIdFromUserId(userId);
    if (!businessId) {
      console.log('updateContactStage: Business ID tidak ditemukan.');
      return res.status(404).json({ message: 'Bisnis tidak ditemukan' });
    }

    // 2. Update stage
    // Langsung update dengan klausa 'where' yang mencakup ID dan businessId
    // Ini adalah cara paling aman untuk multi-tenancy
    console.log(`updateContactStage: Mencoba update stage untuk kontak ${id} di business ${businessId}...`);
    
    const updatedContact = await prisma.contact.update({
      where: {
        id: String(id),
        businessId: businessId, // Kunci Multi-tenancy
      },
      data: {
        stage: stage as PipelineStage,
      },
    });

    console.log('updateContactStage: Stage berhasil diupdate.');
    res.json(updatedContact);
    console.log('--- updateContactStage Controller END (Success) ---');

  } catch (error: any) {
    console.error("!!! updateContactStage Controller ERROR !!!");
    console.error(`Error updating contact stage ${id}:`, error);
    
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2025') {
        // Prisma error code for "Record to update/delete not found"
        console.log('updateContactStage: Error P2025 - Kontak tidak ditemukan atau bukan milik bisnis ini.');
        return res.status(404).json({ message: 'Kontak tidak ditemukan atau Anda tidak punya izin' });
      }
    }
    
    res.status(500).json({ message: 'Server error saat mengupdate stage' });
    console.log('--- updateContactStage Controller END (Error) ---');
  }
};