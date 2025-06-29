# **Integrating AWS Secrets Manager with Kubernetes Secrets in EKS**

---

## **Step-by-Step Guide**

---

### **1. Install the Secrets Store CSI Driver**
The `--set syncSecret.enabled=true` option ensures that Kubernetes secrets are automatically created when needed.

```bash
helm install csi-secrets-store secrets-store-csi-driver/secrets-store-csi-driver \
  --namespace kube-system --set syncSecret.enabled=true
```

---

### 2. Create an AWS Secrets Manager Secret
Store your database credentials (or other sensitive data) in AWS Secrets Manager.

```bash
REGION=us-east-1
aws --region "$REGION" secretsmanager create-secret --name proshop-db-secrets --secret-string '{"dbuser":"myadmin", "dbpassword":"superpass"}'
```

---
## **3. Create an IAM Policy for Secret Access**  
Create an IAM policy allowing access to the specific secret.

```bash
aws --region "$REGION" iam create-policy --policy-name proshop-secrets-policy --policy-document '{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Effect": "Allow",
            "Action": ["secretsmanager:GetSecretValue", "secretsmanager:DescribeSecret"],
            "Resource": ["arn:aws:secretsmanager:us-east-1:<your-account-id>:secret:proshop-db-secrets"]
        }
    ]
}'
```

---

### **4. Associate an OIDC Provider with the Cluster**  
If not already done, associate an OIDC provider to link IAM roles to service accounts.

```bash
CLUSTERNAME=eks-dev
eksctl utils associate-iam-oidc-provider --region "$REGION" --cluster "$CLUSTERNAME" --approve
```

---

### **5. Create a Service Account Linked to the IAM Role**  
Attach the IAM policy to a Kubernetes service account for the pod.

```bash
eksctl create iamserviceaccount --name proshop-secrets-sa --region "$REGION" --cluster "$CLUSTERNAME" \
  --attach-policy-arn arn:aws:iam::<your-account-id>:policy/proshop-secrets-policy --approve --override-existing-serviceaccounts
```

---

### **6. Create a SecretProviderClass**  
Define the **SecretProviderClass** to retrieve secrets from AWS and map them to Kubernetes.

```yaml
apiVersion: secrets-store.csi.x-k8s.io/v1
kind: SecretProviderClass
metadata:
  name: proshop-secrets-provider
  namespace: shop-app
spec:
  provider: aws
  secretObjects:
    - secretName: proshop-db-secrets-k8s
      type: Opaque
      data:
        - objectName: dbuser
          key: dbuser
        - objectName: dbpassword
          key: dbpassword
  parameters:
    objects: |
      - objectName: "proshop-db-secrets"
        objectType: "secretsmanager"
```

---

### **7. Apply the Configuration**  
Apply the **SecretProviderClass** configuration using `kubectl`:

```bash
kubectl apply -f proshop-secrets-provider.yaml
```

---

### **8. Update the Backend Deployment to Use Secrets**  
Define a deployment for the backend app to retrieve secrets as environment variables.

**Example Deployment (`backend-deployment.yaml`):**

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: proshop-backend
  namespace: shop-app
spec:
  replicas: 1
  selector:
    matchLabels:
      app: proshop-backend
  template:
    metadata:
      labels:
        app: proshop-backend
    spec:
      serviceAccountName: proshop-secrets-sa
      containers:
      - name: backend
        image: <backend-image>
        env:
          - name: DBUSER
            valueFrom:
              secretKeyRef:
                name: proshop-db-secrets-k8s
                key: dbuser
          - name: DBPASSWORD
            valueFrom:
              secretKeyRef:
                name: proshop-db-secrets-k8s
                key: dbpassword
```

---

### **9. Apply the Backend Deployment**  
Use the following command to deploy the backend:

```bash
kubectl apply -f backend-deployment.yaml
```

---

### **10. Verify the Secret Injection**  
Check the pods to ensure they are running successfully and that secrets are injected properly.

```bash
kubectl get pods -n shop-app
kubectl logs <pod-name>
```

---

### **11. (Optional) Mount Secrets as Files**  
If needed, you can also mount secrets as files by modifying the **SecretProviderClass** and deployment configuration.

---

### **Explanation of the Workflow**  
1. **Secrets are securely stored** in AWS Secrets Manager.  
2. **ASCP dynamically syncs** these secrets to Kubernetes as either files or environment variables.  
3. The backend pods **retrieve the secrets** securely at runtime via the Kubernetes service account linked to an IAM role.

---

### **Common Issues and Troubleshooting**  

| **Issue**                           | **Cause**                                                  | **Solution**                                                 |
|------------------------------------ |------------------------------------------------------------|--------------------------------------------------------------|
| Pod cannot access secrets           | Incorrect IAM role or missing permissions                  | Verify IAM policy and service account setup                  |
| Secrets not syncing to Kubernetes   | `syncSecret.enabled=true` not set or misconfigured YAML    | Ensure correct configuration of SecretProviderClass          |
| Environment variables not injected  | Incorrect mapping of secret keys                           | Check secret names and key references in the deployment YAML |

---

### **Best Practices**  
- Regularly rotate secrets in AWS Secrets Manager to enhance security.  
- Monitor secret usage and access using AWS CloudWatch logs.  
- For production environments, ensure that TLS is enabled for secure communication between services.  

---

### **References and Documentation**  
- [AWS Secrets Manager Documentation](https://docs.aws.amazon.com/secretsmanager/)  
- [Kubernetes Secrets](https://kubernetes.io/docs/concepts/configuration/secret/)  
- [Secrets Store CSI Driver](https://secrets-store-csi-driver.sigs.k8s.io/)  
- [Guided instructions from 312 School: Syncing AWS Secrets Manager secrets to Kubernetes secrets in EKS](https://github.com/312school/aws-secrets-sync-with-k8s/blob/main/README.md)  
- [Demo from 312 School: AWS Secrets Manager and Kubernetes integration](https://canvas.312.school/courses/175/discussion_topics/6169?module_item_id=2596)



This guide ensures secure and scalable secret management for Kubernetes-based Proshop App deployment.
p
