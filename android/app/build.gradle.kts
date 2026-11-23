plugins {
    id("com.android.application")
}

val stageWebAssets by tasks.registering(Sync::class) {
    from(rootProject.layout.projectDirectory.dir("../dist")) {
        exclude("server/**", ".openai/**", "_appgen_meta/**")
    }
    into(layout.buildDirectory.dir("generated/cedAssets/web"))
}

android {
    namespace = "br.com.cozinhaemdia.app"
    compileSdk = 36

    defaultConfig {
        applicationId = "br.com.cozinhaemdia.app"
        minSdk = 26
        targetSdk = 36
        versionCode = 13
        versionName = "0.13"
    }

    buildTypes {
        debug {
            applicationIdSuffix = ".teste"
            versionNameSuffix = "-teste"
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    sourceSets.getByName("main").assets.srcDir(layout.buildDirectory.dir("generated/cedAssets"))
}

tasks.named("preBuild") {
    dependsOn(stageWebAssets)
}

dependencies {
    implementation("androidx.webkit:webkit:1.14.0")
}
