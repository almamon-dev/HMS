<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DoctorAccountTest extends TestCase
{
    use RefreshDatabase;

    private const CREDENTIALS = [
        'bmdc_number' => 'A-12345', 'qualification' => 'MBBS',
        'institution' => 'Test Medical College', 'graduation_year' => 2018,
        'experience_years' => 5, 'designation' => 'Consultant', 'phone' => '01700000000',
    ];

    private function documents(): array
    {
        return [
            'bmdc_certificate' => \Illuminate\Http\UploadedFile::fake()->createWithContent('registration.pdf', "%PDF-1.4\nregistration"),
            'degree_certificate' => \Illuminate\Http\UploadedFile::fake()->createWithContent('degree.pdf', "%PDF-1.4\ndegree"),
        ];
    }

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
        $this->seed(\Database\Seeders\DoctorSeeder::class);
    }

    public function test_public_doctor_list_returns_active_doctors(): void
    {
        $res = $this->getJson('/api/v1/doctors/public');

        $res->assertStatus(200)
            ->assertJsonStructure(['doctors', 'grouped_by_department'])
            ->assertJsonFragment(['name' => 'Prof. Dr. Tanvir Ahmed']);
    }

    public function test_superadmin_can_create_doctor_with_login_account_and_doctor_can_login(): void
    {
        $superadmin = User::where('email', 'superadmin@hospital.local')->firstOrFail();
        $token = $superadmin->createToken('test-sa')->plainTextToken;

        $create = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->postJson('/api/v1/doctors', [
                'name' => 'Dr. Tasnim Ara',
                'designation' => 'Consultant',
                'department' => 'Dermatology',
                'email' => 'tasnim.derm@hospital.local',
                'password' => 'DoctorPass123',
                'phone' => '+8801711-998811',
                'chamber_room' => 'Chamber 410 (4th Floor)',
                'branches' => ['Dhanmondi Main'],
                'days' => ['Saturday', 'Monday', 'Wednesday'],
                'opd_fee' => 1100,
                'video_fee' => 900,
            ]);

        $create->assertStatus(201)
            ->assertJsonPath('doctor.name', 'Dr. Tasnim Ara')
            ->assertJsonPath('doctor.user.email', 'tasnim.derm@hospital.local')
            ->assertJsonPath('doctor.user.role', 'doctor');

        // Verify the newly created doctor appears in public doctor list
        $publicRes = $this->getJson('/api/v1/doctors/public');
        $publicRes->assertStatus(200)
            ->assertJsonFragment(['name' => 'Dr. Tasnim Ara']);

        // Verify the newly created doctor account can log in
        $login = $this->postJson('/api/v1/auth/login', [
            'email' => 'tasnim.derm@hospital.local',
            'password' => 'DoctorPass123',
            'role' => 'doctor',
        ]);

        $login->assertStatus(200)
            ->assertJsonStructure(['token', 'user'])
            ->assertJsonPath('user.role', 'doctor');
    }

    public function test_doctor_registration_requires_admin_verification_before_login_and_listing(): void
    {
        $reg = $this->postJson('/api/v1/doctors/register', [
            'name' => 'Dr. Imran Chowdhury',
            'designation' => 'Consultant',
            'department' => 'Neurology',
            'email' => 'imran.pending@hospital.local',
            'password' => 'PendingPass123',
            'phone' => '+8801711-334455',
        ] + self::CREDENTIALS + $this->documents());

        $reg->assertStatus(201)
            ->assertJsonPath('doctor.verification_status', 'Pending')
            ->assertJsonPath('doctor.user.status', 'pending')
            ->assertJsonPath('doctor.bmdc_number', 'A-12345');

        $doctorId = $reg->json('doctor.id');

        // Cannot login while pending verification
        $blockedLogin = $this->postJson('/api/v1/auth/login', [
            'email' => 'imran.pending@hospital.local',
            'password' => 'PendingPass123',
        ]);
        $blockedLogin->assertStatus(403)
            ->assertJsonPath('code', 'doctor_verification_required')
            ->assertJsonMissingPath('token')
            ->assertJsonPath('success', false);

        // Does NOT appear in public list while pending
        $publicBefore = $this->getJson('/api/v1/doctors/public');
        $publicBefore->assertStatus(200)
            ->assertJsonMissing(['name' => 'Dr. Imran Chowdhury']);

        // Hospital admin verifies the doctor account
        $admin = User::where('role', 'admin')->firstOrFail();
        $token = $admin->createToken('test-admin')->plainTextToken;

        $verify = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->postJson("/api/v1/doctors/{$doctorId}/verify");

        $verify->assertStatus(200)
            ->assertJsonPath('doctor.verification_status', 'Verified')
            ->assertJsonPath('doctor.status', 'Active')
            ->assertJsonPath('doctor.user.status', 'active');

        // Now doctor CAN login and appears in public doctor list
        $allowedLogin = $this->postJson('/api/v1/auth/login', [
            'email' => 'imran.pending@hospital.local',
            'password' => 'PendingPass123',
        ]);
        $allowedLogin->assertStatus(200)
            ->assertJsonStructure(['token', 'user']);

        $publicAfter = $this->getJson('/api/v1/doctors/public');
        $publicAfter->assertStatus(200)
            ->assertJsonFragment(['name' => 'Dr. Imran Chowdhury']);
    }
    public function test_doctor_dashboard_checks_current_verification_even_with_an_existing_token(): void
    {
        $user = User::where('email', 'doctor@hospital.local')->firstOrFail();
        $this->actingAs($user, 'sanctum');
        $this->getJson('/api/v1/doctor/dashboard')->assertOk();
        \App\Modules\Staff\Infrastructure\Persistence\DoctorModel::where('user_id', $user->id)
            ->update(['verification_status' => 'Pending']);
        $this->getJson('/api/v1/doctor/dashboard')->assertForbidden();
        $this->getJson('/api/v1/doctor/appointments')->assertForbidden();
    }

    public function test_only_administrators_can_review_and_a_rejection_is_final(): void
    {
        $credentials = ['email' => 'new.doctor@example.test', 'password' => 'DoctorPass123'];
        $application = $credentials + ['name' => 'Dr. Islam', 'department' => 'Medicine'] + self::CREDENTIALS + $this->documents();
        $id = $this->postJson('/api/v1/doctors/register', $application)->assertCreated()->json('doctor.id');
        $application['email'] = strtoupper($credentials['email']);
        $this->postJson('/api/v1/doctors/register', $application)->assertUnprocessable()->assertJsonValidationErrors('email');

        $this->actingAs(User::where('role', 'patient')->firstOrFail(), 'sanctum');
        $this->getJson("/api/v1/doctors/{$id}/documents/bmdc_certificate")->assertForbidden();
        $this->postJson("/api/v1/doctors/{$id}/verify")->assertForbidden();

        $this->actingAs(User::where('role', 'admin')->firstOrFail(), 'sanctum');
        $this->get("/api/v1/doctors/{$id}/documents/degree_certificate")->assertOk()->assertContent("%PDF-1.4\ndegree");
        $this->getJson('/api/v1/doctors')->assertOk()->assertJsonFragment(['id' => $id]);
        $this->postJson("/api/v1/doctors/{$id}/reject")->assertOk()->assertJsonPath('doctor.user.status', 'rejected');
        $this->postJson("/api/v1/doctors/{$id}/verify")->assertConflict();
        $this->postJson('/api/v1/auth/login', $credentials)->assertForbidden();
        $this->getJson('/api/v1/doctors/public')->assertJsonMissing(['email' => $credentials['email']]);
    }

}

