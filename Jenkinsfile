pipeline {
    agent any

    options {
        skipDefaultCheckout(true)
        timestamps()
        timeout(time: 15, unit: 'MINUTES')
        buildDiscarder(logRotator(numToKeepStr: '10'))
        disableConcurrentBuilds()
    }

    environment {
        IMAGE_NAME    = 'jenkins-cicd-demo'
        APP_CONTAINER = 'jenkins-demo-app'
        HOST_PORT     = '3001'
        DATABASE_URL  = 'postgres://demo-db:5432/app'   // Faz 7'de Credentials'a taşınacak
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                script {
                    def sha = sh(script: 'git rev-parse --short HEAD', returnStdout: true).trim()
                    env.IMAGE_TAG = "${env.BUILD_NUMBER}-${sha}"
                }
                echo "Image tag: ${env.IMAGE_TAG}"
            }
        }

        // Fail fast: önce test, sonra prod image.
        stage('Test') {
            steps {
                sh 'docker build -f Dockerfile.test -t ${IMAGE_NAME}-test:${IMAGE_TAG} .'
                sh 'docker run --rm ${IMAGE_NAME}-test:${IMAGE_TAG}'
            }
            post {
                always { sh 'docker rmi ${IMAGE_NAME}-test:${IMAGE_TAG} || true' }
            }
        }

        stage('Build') {
            steps {
                sh 'docker build -t ${IMAGE_NAME}:${IMAGE_TAG} .'
            }
        }

        stage('Deploy') {
            steps {
                script {
                    // Rollback hedefi: şu an çalışan image (ilk deploy'da boş).
                    env.PREV_IMAGE = sh(
                        script: "docker inspect --format='{{.Config.Image}}' ${APP_CONTAINER} 2>/dev/null || true",
                        returnStdout: true
                    ).trim()
                    echo "Onceki image: ${env.PREV_IMAGE ?: 'yok'}"
                }

                sh '''
                    docker rm -f ${APP_CONTAINER} || true
                    docker run -d --name ${APP_CONTAINER} \
                      -p ${HOST_PORT}:3000 \
                      -e DATABASE_URL="${DATABASE_URL}" \
                      --restart unless-stopped \
                      ${IMAGE_NAME}:${IMAGE_TAG}
                '''

                // sleep 5 yerine: 10 deneme x 2 sn, ilk başarıda çık.
                sh '''
                    for i in $(seq 1 10); do
                      if docker exec ${APP_CONTAINER} node -e "fetch('http://127.0.0.1:3000/health').then(r => r.json()).then(d => { console.log(d); process.exit(d.status === 'UP' ? 0 : 1) }).catch(() => process.exit(1))"; then
                        echo "Health OK (deneme $i)"
                        exit 0
                      fi
                      echo "Health bekleniyor... ($i/10)"
                      sleep 2
                    done
                    echo "Health BASARISIZ"
                    exit 1
                '''
            }
            post {
                failure {
                    script {
                        if (env.PREV_IMAGE) {
                            echo "ROLLBACK -> ${env.PREV_IMAGE}"
                            sh """
                                docker rm -f ${APP_CONTAINER} || true
                                docker run -d --name ${APP_CONTAINER} \
                                  -p ${HOST_PORT}:3000 \
                                  -e DATABASE_URL="${DATABASE_URL}" \
                                  --restart unless-stopped \
                                  ${env.PREV_IMAGE}
                            """
                        } else {
                            echo 'Rollback icin onceki surum yok.'
                        }
                    }
                }
            }
        }
    }

    post {
        success { echo "SUCCESS: ${IMAGE_NAME}:${IMAGE_TAG} canlida." }
        failure { echo 'FAILED: Console Output loglarini kontrol edin.' }
        always {
            sh 'docker image prune -f || true'
            cleanWs()
        }
    }
}
