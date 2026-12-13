import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { DRIZZLE_DB } from '../../database/database.constants';
import type { DrizzleDB } from '../../database/database.module';
import {
  type StudentProfile,
  studentProfilesTable,
  type User,
  usersTable,
} from '../../database/schema';
import { LoginDto } from './dto/login.dto';
import { type EducationLevel, RegisterDto } from './dto/register.dto';

// Daftar kelas yang sah untuk setiap jenjang
const KELAS_PER_JENJANG: Record<EducationLevel, string[]> = {
  SD: ['4', '5', '6'],
  SMP: ['7', '8', '9'],
  SMA: ['10', '11', '12', 'Gap Year'],
  Umum: ['Umum'],
};

@Injectable()
export class AuthService {
  constructor(@Inject(DRIZZLE_DB) private readonly db: DrizzleDB) {}

  getModuleInfo() {
    return {
      module: 'auth',
      owner: 'Kaisar Rayfa Al Baihaqqi (103022400110)',
      databaseConnected: Boolean(this.db),
    };
  }

  // Registrasi akun siswa baru + simpan profil jenjangnya
  async register(dto: RegisterDto) {
    // 1. Cek apakah kelas cocok dengan jenjang yang dipilih
    const daftarKelas = KELAS_PER_JENJANG[dto.level] ?? [];
    if (!daftarKelas.includes(String(dto.grade))) {
      throw new BadRequestException(
        `Pilihan kelas ${dto.grade} tidak sesuai dengan jenjang ${dto.level}.`,
      );
    }

    // 2. Rapikan format email (huruf kecil) dan nomor WhatsApp
    const email = dto.email.trim().toLowerCase();
    const whatsapp = dto.whatsapp.trim().replace(/[\s-]/g, '');

    // 3. Cek apakah email sudah dipakai akun lain
    const [sudahAda] = await this.db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.email, email))
      .limit(1);

    if (sudahAda) {
      throw new ConflictException('Alamat email sudah terdaftar.');
    }

    // 4. Ubah kata sandi jadi hash (jangan simpan sandi asli di database)
    const passwordHash = await bcrypt.hash(dto.password, 10);

    // 5. Simpan ke tabel users lalu student_profiles dalam 1 transaksi
    const hasil = await this.db.transaction(async (tx) => {
      const [userBaru] = await tx
        .insert(usersTable)
        .values({
          fullname: dto.fullname.trim(),
          email,
          passwordHash,
          whatsapp,
          role: 'student',
        })
        .returning();

      const [profilBaru] = await tx
        .insert(studentProfilesTable)
        .values({
          userId: userBaru.id,
          level: dto.level,
          grade: String(dto.grade),
        })
        .returning();

      return { user: userBaru, profile: profilBaru };
    });

    // 6. Kembalikan data tanpa passwordHash
    return {
      status: 'success',
      message: 'Pendaftaran akun berhasil.',
      data: {
        user: this.hapusPassword(hasil.user),
        profile: hasil.profile,
      },
    };
  }

  // Login menggunakan email dan kata sandi
  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();

    // 1. Cari user berdasarkan email
    const [user] = await this.db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, email))
      .limit(1);

    if (!user) {
      throw new UnauthorizedException(
        'Email atau kata sandi yang Anda masukkan salah.',
      );
    }

    // 2. Cocokkan sandi yang diketik dengan hash di database
    const sandiCocok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!sandiCocok) {
      throw new UnauthorizedException(
        'Email atau kata sandi yang Anda masukkan salah.',
      );
    }

    // 3. Ambil profil siswa (jika role-nya student)
    let profile: StudentProfile | null = null;
    if (user.role === 'student') {
      const [dataProfil] = await this.db
        .select()
        .from(studentProfilesTable)
        .where(eq(studentProfilesTable.userId, user.id))
        .limit(1);
      profile = dataProfil ?? null;
    }

    // 4. Kembalikan data user (tanpa passwordHash) dan profilnya
    return {
      status: 'success',
      message: 'Login berhasil.',
      data: {
        user: this.hapusPassword(user),
        profile,
      },
    };
  }

  // Buang field passwordHash agar tidak pernah terkirim ke frontend
  private hapusPassword(user: User) {
    const { passwordHash: _passwordHash, ...dataAman } = user;
    return dataAman;
  }
}
